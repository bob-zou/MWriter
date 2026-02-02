# MWriter

一款优雅的 Markdown 编辑器，专为 Mac 设计，提供流畅的所见即所得编辑体验。

## 下载安装
https://github.com/bob-zou/MWriter/releases

## 特性

### 编辑体验

- **所见即所得** - 基于 Milkdown 的 WYSIWYG 编辑模式，实时预览 Markdown 渲染效果
- **浮动工具栏** - 选中文本时自动显示格式工具栏，支持：
  - 粗体、斜体、删除线
  - 链接、行内代码
  - 文字颜色、背景色、字体大小
- **表格编辑** - 可视化表格编辑工具栏，支持：
  - 添加/删除行和列
  - 设置列对齐方式（左/中/右）
  - Tab 键在单元格间快速导航
- **代码块** - 支持语言选择和多种代码高亮主题：
  - 行号固定，水平滚动时不移动
  - 语言选择器和复制按钮
  - 复制成功反馈动画
- **自动保存** - 文件修改后 0.5 秒自动保存

### 文件管理

- **多文件夹支持** - 可同时打开多个文件夹
- **文件树** - 侧边栏展示文件夹结构，支持：
  - 新建/重命名/删除文件和文件夹
  - 复制文件（生成 `filename_copy.ext`）
  - 拖放移动文件和文件夹
  - 右键上下文菜单
- **多格式支持** - 支持 `.md`、`.markdown`、`.txt` 等文本文件
- **记忆功能** - 自动记住上次打开的文件夹和文件

### 导出功能

- 导出为 HTML 文件
- 导出为 PDF 文件

### 个性化

- **应用主题** - 亮色、暗色、跟随系统
- **代码主题** - 多种代码高亮主题可选：
  - One Dark
  - GitHub Dark / Light
  - Dracula
  - Nord
  - VS Code Dark
  - Atom One
  - Xcode Dark / Light

## 快捷键

| 功能 | 快捷键 |
|------|--------|
| 新建文件 | `Cmd+N` |
| 打开文件 | `Cmd+O` |
| 打开文件夹 | `Cmd+Shift+O` |
| 保存 | `Cmd+S` |
| 另存为 | `Cmd+Shift+S` |
| 切换侧边栏 | `Cmd+B` |
| 打开设置 | `Cmd+,` |
| 粗体 | `Cmd+B` |
| 斜体 | `Cmd+I` |
| 删除线 | `Cmd+Shift+X` |
| 行内代码 | `Cmd+\`` |
| 代码块 | `Cmd+Shift+\`` |
| 插入链接 | `Cmd+K` |
| 查找 | `Cmd+F` |
| 替换 | `Cmd+H` |
| Cmd+点击链接 | 在浏览器打开 |

## 技术栈

- **框架**: Electron 40 + React 19
- **编辑器**: Milkdown (ProseMirror)
- **代码编辑**: CodeMirror 6
- **构建工具**: Vite + Electron Forge
- **样式**: Tailwind CSS
- **状态管理**: Zustand
- **语言**: TypeScript

## 性能优化

- **编辑器懒加载** - 首屏 UI 立即渲染，编辑器在后台加载
- **主题动态导入** - 代码高亮主题按需加载，减少初始包体积
- **语言数据延迟加载** - 仅加载常用编程语言（~25 种），其余按需加载

## 开发

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm start
```

### 代码检查

```bash
# ESLint 检查
npm run lint

# ESLint 自动修复
npm run lint:fix

# TypeScript 类型检查
npm run typecheck

# Prettier 格式化
npm run format
```

### 构建与打包

#### 开发调试打包

```bash
# 打包应用（不生成安装包）
npm run package
```

输出目录：`out/MWriter-darwin-universal/`

#### 生成 DMG 安装包

```bash
# 构建 DMG（默认 Universal，同时支持 Intel 和 Apple Silicon）
npm run make
```

输出目录：`out/make/`

#### 指定架构打包

```bash
# 仅 Apple Silicon (M1/M2/M3)
npm run make -- --arch=arm64

# 仅 Intel
npm run make -- --arch=x64

# Universal（默认，体积约为单架构 2 倍）
npm run make -- --arch=universal
```

#### 架构说明

| 架构 | 说明 | 适用场景 |
|------|------|----------|
| `universal` | 同时支持 Intel 和 Apple Silicon | 通用分发 |
| `arm64` | 仅 Apple Silicon | M 系列芯片 Mac |
| `x64` | 仅 Intel | 旧款 Intel Mac |

#### 自定义应用图标

1. 准备 1024x1024 PNG 图标
2. 生成 `.icns` 文件：

```bash
# 创建 iconset
mkdir icon.iconset
sips -z 16 16     icon_1024.png --out icon.iconset/icon_16x16.png
sips -z 32 32     icon_1024.png --out icon.iconset/icon_16x16@2x.png
sips -z 32 32     icon_1024.png --out icon.iconset/icon_32x32.png
sips -z 64 64     icon_1024.png --out icon.iconset/icon_32x32@2x.png
sips -z 128 128   icon_1024.png --out icon.iconset/icon_128x128.png
sips -z 256 256   icon_1024.png --out icon.iconset/icon_128x128@2x.png
sips -z 256 256   icon_1024.png --out icon.iconset/icon_256x256.png
sips -z 512 512   icon_1024.png --out icon.iconset/icon_256x256@2x.png
sips -z 512 512   icon_1024.png --out icon.iconset/icon_512x512.png
sips -z 1024 1024 icon_1024.png --out icon.iconset/icon_512x512@2x.png

# 生成 icns
iconutil -c icns icon.iconset -o resources/icon.icns
```

3. 将 `icon.icns` 放入 `resources/` 目录

#### 注意事项

- **首次打包较慢**：Universal 包需要下载两个架构的 Electron
- **代码签名**：正式发布需要 Apple Developer 证书签名，否则用户打开时会提示"无法验证开发者"
- **公证（Notarization）**：上架 Mac App Store 或避免 Gatekeeper 警告需要进行公证

## 项目结构

```
src/
├── main/                   # Electron 主进程
│   ├── index.ts           # 主进程入口
│   ├── menu.ts            # 应用菜单
│   ├── fileSystem.ts      # 文件系统操作
│   └── settings.ts        # 设置管理
├── preload.ts             # 预加载脚本
└── renderer/              # 渲染进程 (React)
    ├── App.tsx            # 应用根组件
    ├── main.tsx           # 渲染进程入口
    ├── components/
    │   ├── Editor/        # 编辑器组件
    │   │   ├── WysiwygEditor.tsx    # WYSIWYG 编辑器
    │   │   ├── FloatingToolbar.tsx  # 浮动格式工具栏
    │   │   ├── TableToolbar.tsx     # 表格编辑工具栏
    │   │   └── marks/               # 自定义标记 (颜色、字号)
    │   ├── Sidebar/       # 侧边栏组件
    │   │   ├── Sidebar.tsx          # 侧边栏主组件
    │   │   ├── FileTree.tsx         # 文件树组件
    │   │   └── ContextMenu.tsx      # 右键菜单
    │   ├── Layout/        # 布局组件
    │   ├── Settings/      # 设置组件
    │   └── Icons.tsx      # 公共图标组件
    ├── stores/            # Zustand 状态管理
    ├── hooks/             # React Hooks
    ├── styles/            # 全局样式
    └── utils/             # 工具函数
```

## 数据存储

应用数据存储在 `~/.MWriter/` 目录：

- `setting.json` - 用户设置（主题、最近打开的文件等）
- `images/` - 通过编辑器上传的图片

## 许可证

MIT License

## 作者

bob.zou <zyp19901009@gmail.com>
