# Исходные видеопролёты

В переданном архиве было **два** MP4, и оба включены в релиз как самостоятельные пролёты.

| Исходное имя | Длительность | Кадр | FPS | Размер | SHA‑256 |
|---|---:|---:|---:|---:|---|
| `модель облет.mp4` | 20,000 с | 1486×890 | 60 | 133 826 098 байт | `0350678d15960afb65b2af48ed27ba99939c179fec42dc9f5597b2b177ccc45d` |
| `видос.mp4` | 20,000 с | 1486×890 | 60 | 85 067 423 байт | `6fe9526efda2485dd62ae0b6ce63c016c5deb26312bb29073de6dab77076399e` |

Веб‑версии:

- `public/assets/video/flight-orbit.mp4` — H.264, 1280×766, 30 FPS, без аудио, faststart;
- `public/assets/video/flight-overview.mp4` — H.264, 1280×766, 30 FPS, без аудио, faststart;
- `flight-orbit-poster.webp` и `flight-overview-poster.webp` — постеры на отметке 4,5 секунды.

Оригинал `модель облет.mp4` превышает лимит GitHub 100 MiB, поэтому оба тяжёлых мастера остаются вне обычного Git‑репозитория. Это исключает случайное смешивание мастеров и веб‑версий.

Использованная схема перекодирования:

```bash
ffmpeg -i INPUT.mp4 -vf "fps=30,scale=1280:-2:flags=lanczos" -an -c:v libx264 -preset medium -crf 23 -profile:v high -level 4.1 -pix_fmt yuv420p -movflags +faststart OUTPUT.mp4
```
