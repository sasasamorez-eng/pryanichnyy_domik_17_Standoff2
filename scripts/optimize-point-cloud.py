#!/usr/bin/env python3
"""Create a browser-friendly PLY from the full photogrammetry point cloud.

The source supplied for this project contains more than eight million points,
normals and a classification byte. The web viewer only needs XYZ and RGB, so
this script keeps a deterministic, evenly spaced sample and removes the unused
properties. NumPy is required only when regenerating the asset; it is not a
runtime dependency of the website.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np


PLY_TYPES: dict[str, str] = {
    "char": "i1",
    "uchar": "u1",
    "int8": "i1",
    "uint8": "u1",
    "short": "<i2",
    "ushort": "<u2",
    "int16": "<i2",
    "uint16": "<u2",
    "int": "<i4",
    "uint": "<u4",
    "int32": "<i4",
    "uint32": "<u4",
    "float": "<f4",
    "float32": "<f4",
    "double": "<f8",
    "float64": "<f8",
}


def read_header(path: Path) -> tuple[int, int, np.dtype]:
    properties: list[tuple[str, str]] = []
    vertex_count: int | None = None
    in_vertex_element = False

    with path.open("rb") as stream:
        if stream.readline().strip() != b"ply":
            raise ValueError("Input is not a PLY file")

        while True:
            line = stream.readline()
            if not line:
                raise ValueError("PLY header is incomplete")
            text = line.decode("ascii", "strict").strip()
            parts = text.split()

            if text == "format binary_little_endian 1.0":
                continue
            if text.startswith("format "):
                raise ValueError("Only binary_little_endian PLY files are supported")
            if parts[:2] == ["element", "vertex"]:
                vertex_count = int(parts[2])
                in_vertex_element = True
                continue
            if parts and parts[0] == "element":
                in_vertex_element = False
                continue
            if in_vertex_element and parts[:1] == ["property"]:
                if parts[1] == "list":
                    raise ValueError("List properties are not supported in the vertex element")
                try:
                    properties.append((parts[2], PLY_TYPES[parts[1]]))
                except (IndexError, KeyError) as error:
                    raise ValueError(f"Unsupported PLY property: {text}") from error
            if text == "end_header":
                header_bytes = stream.tell()
                break

    if vertex_count is None:
        raise ValueError("PLY does not contain a vertex element")

    names = {name for name, _ in properties}
    required = {"x", "y", "z", "red", "green", "blue"}
    if not required.issubset(names):
        raise ValueError(f"PLY is missing required properties: {sorted(required - names)}")

    return header_bytes, vertex_count, np.dtype(properties)


def optimize(source: Path, destination: Path, max_points: int) -> dict[str, object]:
    offset, source_count, source_dtype = read_header(source)
    stride = max(1, math.ceil(source_count / max_points))
    source_data = np.memmap(
        source,
        dtype=source_dtype,
        mode="r",
        offset=offset,
        shape=(source_count,),
    )
    sample = source_data[::stride]

    web_dtype = np.dtype([
        ("x", "<f4"),
        ("y", "<f4"),
        ("z", "<f4"),
        ("red", "u1"),
        ("green", "u1"),
        ("blue", "u1"),
    ])
    web_data = np.empty(sample.shape[0], dtype=web_dtype)
    for name in web_dtype.names or ():
        web_data[name] = sample[name]

    destination.parent.mkdir(parents=True, exist_ok=True)
    header = "\n".join([
        "ply",
        "format binary_little_endian 1.0",
        "comment Browser-optimized deterministic sample",
        f"element vertex {web_data.shape[0]}",
        "property float x",
        "property float y",
        "property float z",
        "property uchar red",
        "property uchar green",
        "property uchar blue",
        "end_header",
        "",
    ]).encode("ascii")

    with destination.open("wb") as stream:
        stream.write(header)
        web_data.tofile(stream)

    bounds = {
        axis: [float(web_data[axis].min()), float(web_data[axis].max())]
        for axis in ("x", "y", "z")
    }
    return {
        "source": str(source),
        "destination": str(destination),
        "source_points": source_count,
        "web_points": int(web_data.shape[0]),
        "stride": stride,
        "bytes": destination.stat().st_size,
        "bounds": bounds,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--max-points", type=int, default=700_000)
    arguments = parser.parse_args()

    if arguments.max_points < 10_000:
        parser.error("--max-points must be at least 10000")
    result = optimize(arguments.source, arguments.destination, arguments.max_points)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
