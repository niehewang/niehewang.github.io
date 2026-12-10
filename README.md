# 聂何望的学术主页

[访问个人主页](https://niehewang.github.io/)

## 维护公开主页

- 在 `index.html` 更新中英文简介、科研项目、论文和招生信息。修改后核对两种语言的内容与链接。
- 新增论文时，在 `index.html` 的中英文列表补齐论文信息和 DOI 或出版社链接，并在 `assets/site.js` 的 `publicationBibtex` 中同步维护引用信息。
- 代表作只收录聂何望署名排第一且发表在 Transactions 期刊的论文。按出版社记录核对作者顺序和期刊名称，并同步更新中英文代表作。
- `assets/site.css` 管理主页样式，`ccf-2026.html` 包含 CCF 与高质量科技期刊速查工具。

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，然后打开 [本地预览](http://127.0.0.1:8000/)。检查中英文切换、论文和招生锚点、手机宽度下的排版，再打开本次新增的论文链接。

提交前可运行 `python .github/scripts/check-site.py` 检查站内链接、锚点和嵌套 404 页面引用，并核对中英文导航、论文条目数及 DOI 是否一致。GitHub Actions 会在拉取请求和推送到 `main` 时运行此检查及 JavaScript 语法检查。发布后在 Actions 查看 Pages 部署记录，并在 [线上主页](https://niehewang.github.io/) 核对更新。

## 个人科研工作台 · Research OS v6

`research-workbench.html` 是个人科研工作台，通过 GitHub Pages 静态部署。

### v6 核心功能

- 今日科研：从 Radar、Drive 项目、阅读待处理、论文库健康中生成下一步提示。
- 多研究方向 Radar：模型版权/模型安全、具身智能/双臂抓取、跨域方法灵感。
- Drive 项目监视：登记长期项目目录，查看最近变动和材料结构。
- Experiment Inspector：识别 seed、retry、status/result/log 等实验文件线索。
- 阅读笔记：论文一键生成结构化 Markdown 阅读卡，可上传回 Drive。
- 项目继续包：生成 `PROJECT_CONTEXT_*.md`，用于新会话或隔一段时间继续项目。
- `/paper` 健康检查：重复组、临时命名、纯 arXiv 编号文件等。
- Drive 整理中心：扫描后人工确认批量重命名/移动，可新建分类文件夹；没有删除功能。

### 隐私

Google Drive access token 只存在当前浏览器页面内存，不写入 GitHub 或 localStorage。
项目目录 ID、摘要、阅读卡等只保存在你的浏览器 localStorage 或你主动上传的 Google Drive 中。
工作区密码属于 GitHub Pages 前端门禁，不是服务器级访问控制。
