# Minest 更新日志：每次上线都要更新

一份页面记录 2026-11-23 以来每次上线的内容，按版本号、时间、模块、平台四种方式整理，附截图。

- 数据：`DOCS/changelog/changelog.json`（只改这个）
- 截图：`DOCS/changelog/shots/*.jpg`
- 生成：`python3 tools/changelog/build.py` → `DOCS/changelog/index.html`（生成文件，不要手改）
- 检查：`python3 tools/changelog/build.py --check`，也在 `node tools/release/check.mjs` 里（`tests/changelog`）。
  版本号（`tools/versions/versions.json`）升了但日志里没有对应版本条目、页面没重新生成、截图缺失，都会失败。
- 线上查看：claude.ai artifact，地址在 `changelog.json` 的 `artifact`。这个目录不部署到网站（`.vercelignore`）。

## 流程（上线到 main 的那次提交里一起做完）

1. **升版本号。** 大页面（`index.html` / `iphone.html` / `ipad.html` / `iPhoneDuo.html` 及 `ios/Minest/Minest/` 里的副本）
   有用户能看到的变化，就给变了的那条线升一版：

   ```
   python3 tools/versions/release.py bump desktop     # 还有 mobile、iPad、iPhoneDuo
   ```

   只改了独立模块（不动大页面）可以不升版，但第 3、4 步照写；下一次升版时，版本条目的摘要把它们一起算进去。

2. **版本条目**（`releases` 末尾加一条）：
   - `at`：上线时间 `YYYY-MM-DD HH:MM`。
   - `versions`：这次升了的线和新版本号，例如 `{"desktop": "2.8", "mobile": "2.7"}`；没升的线不写。
   - `summary`：这一版的内容，一两句，带 PR 编号。

3. **时间线**（`days`）：当天已有就往 `items` 里加，没有就新建
   `{"date": "12-03", "note": "周四 · N 提交", "items": [...]}`。
   每条 `{"text": "...", "prs": ["#81"], "versions": ["desktop 2.8 · mobile 2.7"]}`，`prs` 和 `versions` 可省。
   升版那天在当天第一条放 `{"versions": [...]}`。

4. **模块**（`modules`）：已有的模块就在它的 `items` 末尾加 `{"date": "12-03", "text": "..."}`，PR 编号加进 `prs`；
   新模块就新建一项，写 `title`、`platforms`（如 `["mobile", "desktop", "iPad", "Duo"]` 或 `["全平台 · 独立页面"]`）、
   `items`，有截图就加 `shot` / `alt` / `caption`。

5. **平台**（`matrix`）：功能在各平台的覆盖有变化时改；当前版本号那一行自动生成。

6. **还没上线的**（`pending`）：上线了的从这里删掉；没上的、等决定的写清楚原因。

7. **统计**（`stats`）：上线后更新。
   - `commits`：`git log origin/main --since=2026-11-23 --no-merges --format=%h | wc -l`
   - `prs`：`gh pr list --repo peckzou/minest --state merged --search "merged:>=2026-11-23" --json number -q length`
   - `main` / `main_at`：上线的 commit 短哈希和时间；`ios_app`：Duo 上装的 App 版本。

8. **截图。** 新模块、或者看起来明显变了的模块，补一张或换一张：
   - 从线上或本地服务器（上线的那个 commit）截，窗口 800×600；手机页面用 375×812。
   - JPEG，最好 100 KB 以内，存成 `DOCS/changelog/shots/<模块>.jpg`。
   - 截图里不能有个人数据（真实学生名字、账号、令牌）。截不到（一直在加载、要登录）就不放，不用旧图冒充。

9. **生成并检查**：

   ```
   python3 tools/changelog/build.py
   python3 tools/changelog/build.py --check
   ```

10. **发布页面。**
    - Claude Code：先用 Artifact `read` 读 `artifact` 地址，再用 `url` 发布 `DOCS/changelog/index.html`，
      `files` 带上 `shots/*.jpg`（发布路径 `shots/<名字>.jpg`）。
    - 其他 agent（Codex、Kiro、Devin 等）不能发布这个页面：提交 json、截图和生成的 index.html 就行，
      在 PR 或提交说明里写一句「更新日志已更新，页面待重新发布」，下一个 Claude Code 会话负责发布。

## 写法

- 中文，平实，从用户的角度写「改了什么、现在能做什么」，不写实现细节。
- 没做完的、有已知问题的照实写（例如「Duo 构建还没有原生部分」），不要把没实现的写成已完成。
- 平台写清楚：mobile = `iphone.html` + App 内 iPhone 页面；desktop = `index.html` + Mac；iPad；Duo = `iPhoneDuo.html`。
- 日期用 `MM-DD`，时间用本地时间。
