#!/usr/bin/env python3
"""Replace OBJ vertex positions with the centered mesh stored in Blender 5.x.

The photogrammetry OBJ keeps its original world offset. The supplied Blender
file has the same topology, but its vertex coordinates are centered around the
intended orbit pivot. Keeping the OBJ faces and UVs avoids a lossy conversion.
"""

from __future__ import annotations

import argparse
import struct
import subprocess
from pathlib import Path


BLEND_HEADER_SIZE = 17
BLOCK_HEADER_SIZE = 32


def read_blend(path: Path) -> bytes:
    result = subprocess.run(
        ["zstd", "--quiet", "--decompress", "--stdout", str(path)],
        check=True,
        stdout=subprocess.PIPE,
    )
    data = result.stdout
    if not data.startswith(b"BLENDER"):
        raise ValueError("The decompressed file is not a Blender file")
    return data


def parse_blocks(data: bytes) -> dict[int, tuple[str, int, int, int]]:
    blocks: dict[int, tuple[str, int, int, int]] = {}
    offset = BLEND_HEADER_SIZE

    while offset + BLOCK_HEADER_SIZE <= len(data):
        code = data[offset : offset + 4].rstrip(b"\0").decode("latin1")
        sdna_index = struct.unpack_from("<I", data, offset + 4)[0]
        old_address, payload_size, count = struct.unpack_from("<QQQ", data, offset + 8)
        payload_offset = offset + BLOCK_HEADER_SIZE
        blocks[old_address] = (code, sdna_index, payload_offset, payload_size)
        offset = payload_offset + payload_size
        if code == "ENDB":
            break

    if offset != len(data):
        raise ValueError("Unsupported or damaged Blender block layout")
    return blocks


def payload(data: bytes, blocks: dict[int, tuple[str, int, int, int]], address: int) -> bytes:
    try:
        _, _, offset, size = blocks[address]
    except KeyError as error:
        raise ValueError(f"Missing Blender data block at 0x{address:x}") from error
    return data[offset : offset + size]


def centered_positions(data: bytes) -> list[tuple[float, float, float]]:
    blocks = parse_blocks(data)
    mesh_blocks = [block for block in blocks.values() if block[0] == "ME"]
    if len(mesh_blocks) != 1:
        raise ValueError(f"Expected one mesh, found {len(mesh_blocks)}")

    _, _, mesh_offset, mesh_size = mesh_blocks[0]
    mesh = data[mesh_offset : mesh_offset + mesh_size]
    vertex_count = struct.unpack_from("<I", mesh, 432)[0]

    attributes_address, attributes_count = struct.unpack_from("<Qi", mesh, 456)
    attributes = payload(data, blocks, attributes_address)
    position_address = 0

    for index in range(attributes_count):
        attribute = attributes[index * 24 : (index + 1) * 24]
        name_address = struct.unpack_from("<Q", attribute, 0)[0]
        name = payload(data, blocks, name_address).split(b"\0", 1)[0].decode("utf-8")
        if name != "position":
            continue
        array_address = struct.unpack_from("<Q", attribute, 16)[0]
        attribute_array = payload(data, blocks, array_address)
        position_address = struct.unpack_from("<Q", attribute_array, 0)[0]
        stored_count = struct.unpack_from("<q", attribute_array, 16)[0]
        if stored_count != vertex_count:
            raise ValueError("Blender position array has an unexpected size")
        break

    if not position_address:
        raise ValueError("The Blender mesh has no position attribute")

    position_bytes = payload(data, blocks, position_address)
    expected_size = vertex_count * 12
    if len(position_bytes) != expected_size:
        raise ValueError("The Blender position buffer has an unexpected byte size")
    return list(struct.iter_unpack("<3f", position_bytes))


def rewrite_obj(obj_path: Path, positions: list[tuple[float, float, float]]) -> None:
    original_lines = obj_path.read_text(encoding="utf-8").splitlines()
    output_lines: list[str] = []
    vertex_index = 0

    for line in original_lines:
        if not line.startswith("v "):
            output_lines.append(line)
            continue
        if vertex_index >= len(positions):
            raise ValueError("OBJ contains more vertices than the Blender mesh")

        trailing = line.split()[4:]
        x, y, z = positions[vertex_index]
        suffix = f" {' '.join(trailing)}" if trailing else ""
        output_lines.append(f"v {x:.9f} {y:.9f} {z:.9f}{suffix}")
        vertex_index += 1

    if vertex_index != len(positions):
        raise ValueError(
            f"OBJ contains {vertex_index} vertices, Blender contains {len(positions)}"
        )

    obj_path.write_text("\n".join(output_lines) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("blend", type=Path)
    parser.add_argument("obj", type=Path)
    args = parser.parse_args()

    positions = centered_positions(read_blend(args.blend))
    rewrite_obj(args.obj, positions)

    centroid = tuple(sum(point[axis] for point in positions) / len(positions) for axis in range(3))
    print(
        f"updated {args.obj}: {len(positions)} vertices; "
        f"centroid=({centroid[0]:.8f}, {centroid[1]:.8f}, {centroid[2]:.8f})"
    )


if __name__ == "__main__":
    main()
