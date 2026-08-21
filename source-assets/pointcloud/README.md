# Исходное облако точек

Полный файл `домик облако.ply`:

- формат: binary little endian PLY 1.0;
- точек: 8 111 016;
- свойства: XYZ, нормали XYZ, RGB, class;
- размер: 227 108 709 байт;
- SHA‑256: `f52835c63edca459775606a5f41b5f975ee6dcc1d5f6f81417eeaf623b0a67d0`.

Границы полного набора:

- X: −25,913357 … 14,592291;
- Y: −4,557199 … 13,967081;
- Z: −32,050076 … −6,877550.

Файл превышает лимит GitHub 100 MiB и слишком тяжёл для устойчивого браузерного просмотра. В репозиторий входит `public/assets/pointcloud/house-cloud.ply`: детерминированная выборка каждой двенадцатой точки, 675 918 точек, только XYZ+RGB, около 9,7 MiB.

Повторная генерация:

```bash
python scripts/optimize-point-cloud.py FULL_SOURCE.ply public/assets/pointcloud/house-cloud.ply --max-points 700000
```

Скрипт требует Python 3 и NumPy только на этапе подготовки ассета.
