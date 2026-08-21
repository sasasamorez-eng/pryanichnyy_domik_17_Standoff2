# Манифест ассетов

## Веб‑ассеты

| Путь | Назначение |
|---|---|
| `public/assets/model/house.obj` | Центрированная OBJ‑геометрия для 3D‑просмотра |
| `public/assets/textures/house-texture.png` | UV‑текстура; отдельно на странице не показывается |
| `public/assets/pointcloud/house-cloud.ply` | Binary PLY, 675 918 точек XYZ+RGB |
| `public/assets/video/flight-orbit.mp4` | Видеопролёт 01, H.264, 20 секунд |
| `public/assets/video/flight-overview.mp4` | Видеопролёт 02, H.264, 20 секунд |
| `public/assets/video/*-poster.webp` | Постеры двух роликов |
| `public/assets/gallery/facade-front.webp` | Полный WebP главного фасада |
| `public/assets/gallery/facade-back.webp` | Полный WebP заднего фасада |
| `public/assets/gallery/facade-left.webp` | Полный WebP левого фасада |
| `public/assets/gallery/facade-right.webp` | Полный WebP правого фасада |
| `public/assets/gallery/site-top.webp` | Полный WebP вида сверху |
| `public/assets/gallery/*-thumb.webp` | Миниатюры атласа; загружаются в сетке |
| `public/assets/images/hero.webp` | Главная обложка |
| `public/assets/images/detail-carving.webp` | Художественный фотоальбом, деталь резьбы |
| `public/assets/images/night.webp` | Художественный фотоальбом, вечерний вид |
| `public/assets/images/winter-facade.webp` | Художественный фотоальбом, зимний фасад |
| `public/assets/images/winter-detail.webp` | Художественный фотоальбом, зимняя деталь |
| `public/assets/icons/favicon.svg` | Иконка вкладки |
| `public/assets/og.png` | Социальное превью 1200×630 |

## Мастер‑файлы в репозитории

| Путь | Назначение |
|---|---|
| `source-assets/model/house-centered.blend` | Редактируемая модель с корректным центром |
| `source-assets/photos/facade-front-original.jpg` | Главный фасад 7 594×8 780 |
| `source-assets/photos/facade-back-original.jpg` | Задний фасад 8 003×8 603 |
| `source-assets/photos/facade-left-original.jpg` | Левый фасад 12 583×7 199 |
| `source-assets/photos/facade-right-original.jpg` | Правый фасад 12 628×8 765 |
| `source-assets/photos/site-top-original.jpg` | Вид сверху 7 863×12 600 |

## Оригиналы вне обычного Git

| Исходник | Причина исключения | Где зафиксирован |
|---|---|---|
| `модель облет.mp4`, 133 826 098 байт | больше лимита GitHub 100 MiB | `source-assets/video/README.md` |
| `видос.mp4`, 85 067 423 байт | мастер не нужен браузеру; хранится вместе с первым исходником | `source-assets/video/README.md` |
| `домик облако.ply`, 227 108 709 байт | больше лимита GitHub и слишком тяжёл для браузера | `source-assets/pointcloud/README.md` |

Контрольные суммы всех включённых файлов находятся в `docs/asset-inventory.json`. После осознанной замены ассета выполните:

```bash
npm run manifest
npm run validate
```

Иконки интерфейса встроены как inline‑SVG в `src/HouseExperience.tsx`, поэтому для них нет отдельных HTTP‑запросов.
