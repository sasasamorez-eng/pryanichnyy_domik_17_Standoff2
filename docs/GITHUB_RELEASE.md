# Публикация в `sasasamorez-eng/pryanichnyy_domik_17_Standoff2`

Репозиторий уже создан, ветка по умолчанию — `main`, видимость — public. На момент подготовки релиза он пустой.

Ниже команды начинаются **с момента, когда командная строка уже открыта внутри распакованной папки проекта**. Они подходят для обычной командной строки Windows, PowerShell и Git Bash.

## 1. Проверить проект до Git

```bash
node --version
git --version
npm ci
npm run check
npm run build
```

Ожидаемый результат:

- Node.js показывает `v22` или новее;
- `npm run check` завершается без ошибок;
- `npm run build` создаёт папку `dist`;
- предупреждение о размере JS‑чанка допустимо, красная ошибка — нет.

Для ручного локального просмотра можно выполнить:

```bash
npm run dev
```

Откройте адрес, показанный Vite. После проверки остановите сервер сочетанием `Ctrl+C`.

## 2. Первый push в готовый пустой репозиторий

Выполняйте по порядку:

```bash
git init
git branch -M main
git remote add origin https://github.com/sasasamorez-eng/pryanichnyy_domik_17_Standoff2.git
git add -- .
git status
git commit -m "Release interactive 3D archive"
git push -u origin main
```

На шаге `git status` убедитесь, что в списке **нет** `node_modules`, `dist` и `standalone`. Папки `public/assets`, `source-assets`, `.github`, `docs`, `scripts` и `src` должны присутствовать.

Если Git впервые просит имя автора:

```bash
git config --global user.name "Ваше имя"
git config --global user.email "ВАША_ПОЧТА@example.com"
git commit -m "Release interactive 3D archive"
git push -u origin main
```

Если команда `git remote add origin ...` сообщает `remote origin already exists`, вместо неё выполните:

```bash
git remote set-url origin https://github.com/sasasamorez-eng/pryanichnyy_domik_17_Standoff2.git
```

После этого продолжайте с `git add -- .`.

## 3. Включить GitHub Pages

1. Откройте [`Settings → Pages`](https://github.com/sasasamorez-eng/pryanichnyy_domik_17_Standoff2/settings/pages).
2. В блоке **Build and deployment** выберите **Source: GitHub Actions**.
3. Откройте [`Actions`](https://github.com/sasasamorez-eng/pryanichnyy_domik_17_Standoff2/actions).
4. Дождитесь зелёного workflow **Deploy GitHub Pages**: сначала `build`, затем `deploy`.
5. Откройте итоговый адрес:

`https://sasasamorez-eng.github.io/pryanichnyy_domik_17_Standoff2/`

Vite автоматически использует путь `/pryanichnyy_domik_17_Standoff2/`, поэтому вручную менять `vite.config.ts` не требуется.

## 4. Что проверить на опубликованном сайте

Откройте DevTools клавишей `F12`.

- **Console**: нет красных ошибок.
- **Network**, фильтр `404`: пусто.
- 3D‑модель появляется и вращается вокруг центра.
- Облако точек загружается только при приближении к его разделу.
- Ровно два видеопролёта воспроизводятся и каждый длится `00:20`.
- Все четыре фасада и вид сверху открываются в лайтбоксе.
- Правый док не обрезается на 1920×1080 и 1366×768.
- На телефоне вместо дока отображается нижняя панель из семи кнопок.
- Fullscreen у модели и облака сохраняет кнопки и собственный курсор.

Прямые диагностические ссылки после публикации:

```text
https://sasasamorez-eng.github.io/pryanichnyy_domik_17_Standoff2/assets/model/house.obj
https://sasasamorez-eng.github.io/pryanichnyy_domik_17_Standoff2/assets/pointcloud/house-cloud.ply
https://sasasamorez-eng.github.io/pryanichnyy_domik_17_Standoff2/assets/video/flight-orbit.mp4
https://sasasamorez-eng.github.io/pryanichnyy_domik_17_Standoff2/assets/video/flight-overview.mp4
```

Каждая ссылка должна открываться или начинать загрузку без 404.

## 5. Следующие обновления

После любых правок:

```bash
npm run check
npm run build
git add -- .
git status
git commit -m "Describe the change"
git push
```

Push в `main` автоматически запускает новую публикацию.

## 6. Ограничения файлов

Не добавляйте в обычный Git исходные файлы:

- `модель облет.mp4` — 133 826 098 байт;
- `домик облако.ply` — 227 108 709 байт.

Они превышают лимит GitHub 100 MiB на один файл. В проект уже включены готовые веб‑версии: два MP4 меньше 10 MiB каждый и PLY около 9,7 MiB. Git LFS для текущего релиза не нужен.

## 7. Если push отклонён

- `Authentication failed`: войдите в GitHub через браузер, Git Credential Manager или GitHub Desktop; обычный пароль аккаунта для Git по HTTPS не используется.
- `rejected ... fetch first`: удалённый репозиторий уже не пуст. Не применяйте `--force`; сначала выполните `git pull --rebase origin main` и разберите возможный конфликт.
- `File ... is larger than 100 MB`: в папку попал тяжёлый исходник. Уберите его из проекта и повторите коммит; не пытайтесь продавить ограничение.
- Ошибка workflow `build`: откройте красный шаг, исправьте первую реальную ошибку, затем сделайте новый commit и push.
