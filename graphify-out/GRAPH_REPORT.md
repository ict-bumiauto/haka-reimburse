# Graph Report - haka-reimburse  (2026-11-15)

## Corpus Check
- Corpus is ~16,914 words - fits in a single context window. You may not need a graph.

## Summary
- 224 nodes · 415 edges · 17 communities (12 shown, 5 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Section Editor & Rich Text
- App Lifecycle & State Store
- Build Config & Export Deps
- Download Menu & Page Export
- Design System Persistence
- Prompt CLI Search & Overrides
- CSV Loader & Stack Search
- BM25 Text Search Engine
- Design Reasoning Rules Engine
- Multi-Domain Design Generator
- Studio Layout & Entry HTML
- A4 Document Renderer & Dates
- PDF Reimbursement Form Reader
- Light/Dark Theme Controller
- Design System Output Formatters
- UI/UX Pro Max Guidelines
- HAKA Auto Brand Logo

## God Nodes (most connected - your core abstractions)
1. `initSectionEditor()` - 22 edges
2. `bindEvents()` - 16 edges
3. `initApp()` - 16 edges
4. `getPageHeader()` - 12 edges
5. `DesignSystemGenerator` - 11 edges
6. `bindHeaderActions()` - 11 edges
7. `initDownloadMenu()` - 10 edges
8. `search()` - 9 edges
9. `renderEditor()` - 9 edges
10. `_search_csv()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `_generate_intelligent_overrides()` --calls--> `search()`  [EXTRACTED]
  .github/prompts/ui-ux-pro-max/scripts/design_system.py → .github/prompts/ui-ux-pro-max/scripts/core.py
- `renderDocument()` --calls--> `getPageHeader()`  [EXTRACTED]
  src/components/documentRenderer.js → src/utils/pageHeader.js
- `bindHeaderActions()` --calls--> `renderDocument()`  [EXTRACTED]
  src/main.js → src/components/documentRenderer.js
- `initApp()` --calls--> `renderDocument()`  [EXTRACTED]
  src/main.js → src/components/documentRenderer.js
- `initSectionEditor()` --calls--> `showToast()`  [EXTRACTED]
  src/components/sectionEditor.js → src/utils/toast.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Design System Persistence & Hierarchical Override Flow** — github_prompts_ui_ux_pro_max_scripts_search, _github_prompts_ui_ux_pro_max_prompt_master_overrides_pattern, _github_prompts_ui_ux_pro_max_prompt_design_system_master_md, _github_prompts_ui_ux_pro_max_prompt_design_system_pages_dir [EXTRACTED 1.00]
- **HAKA AUTO Reimbursement Studio UI Shell** — index_app_navbar, index_studio_container, index_sections_container, index_preview_viewport, index_a4_document_preview [EXTRACTED 1.00]

## Communities (17 total, 5 thin omitted)

### Community 0 - "Section Editor & Rich Text"
Cohesion: 0.13
Nodes (30): applyListStyle(), BULLET_STYLES, closestFromSelection(), escapeAttr(), FONT_OPTIONS, FONT_SIZE_OPTIONS, initSectionEditor(), addNewPageWith3Sections() (+22 more)

### Community 1 - "App Lifecycle & State Store"
Cohesion: 0.15
Nodes (23): SAMPLE_DATA, applyZoom(), appState, autoFitZoom(), bindHeaderActions(), bindZoomControls(), formOffset(), getDocumentFilename() (+15 more)

### Community 2 - "Build Config & Export Deps"
Cohesion: 0.10
Nodes (20): dependencies, html2canvas@^1.4.1, jspdf@^2.5.2, pdfjs-dist@^4.10.38, tesseract.js@^7.0.0, devDependencies, vite@^6.2.0, name (+12 more)

### Community 3 - "Download Menu & Page Export"
Cohesion: 0.31
Nodes (12): describeNumbers(), initDownloadMenu(), currentSelection(), openPanel(), refresh(), parsePageRange(), captureSheet(), exportPagesToPdf() (+4 more)

### Community 4 - "Design System Persistence"
Cohesion: 0.19
Nodes (5): _detect_page_type(), format_master_md(), format_page_override_md(), _generate_intelligent_overrides(), persist_design_system()

### Community 5 - "Prompt CLI Search & Overrides"
Cohesion: 0.17
Nodes (4): design-system/MASTER.md, design-system/pages/, ui-reasoning.csv, format_output()

### Community 10 - "Studio Layout & Entry HTML"
Cohesion: 0.27
Nodes (10): A4 Document Preview Canvas (#a4-document-preview), Top Navigation Bar (app-navbar), HAKA AUTO Reimbursement Entry Page (index.html), /assets/haka-auto-logo.png, /src/main.js, A4 Live Preview Viewport (preview-viewport), Dynamic Form & Tabs Container (#sections-container), Main Studio Workspace (studio-container) (+2 more)

### Community 11 - "A4 Document Renderer & Dates"
Cohesion: 0.36
Nodes (5): escapeHtml(), renderDocument(), BULAN_INDONESIA, formatIndonesianDate(), HARI_INDONESIA

### Community 12 - "PDF Reimbursement Form Reader"
Cohesion: 0.36
Nodes (7): collectValue(), DEPARTMENT_LABELS, EVENT_LABELS, NAME_LABELS, normalize(), readValueNextToLabel(), RIGHT_COLUMN_LABELS

### Community 13 - "Light/Dark Theme Controller"
Cohesion: 0.61
Nodes (7): applyTheme(), getTheme(), initTheme(), mountToggleButton(), readSavedTheme(), saveTheme(), systemTheme()

### Community 14 - "Design System Output Formatters"
Cohesion: 0.29
Nodes (3): format_ascii_box(), format_markdown(), generate_design_system()

### Community 16 - "HAKA Auto Brand Logo"
Cohesion: 0.67
Nodes (4): HAKA Auto Brand Identity, HAKA Auto Brand Logo, Deep Teal Monochrome Palette, Stylized HAKA Geometric Wordmark

## Knowledge Gaps
- **7 isolated node(s):** `ui-reasoning.csv`, `design-system/MASTER.md`, `design-system/pages/`, `html-tailwind Default Stack`, `Inline Theme Initialization Script` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 75 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `pdfjs-dist` connect `Build Config & Export Deps` to `App Lifecycle & State Store`, `PDF Reimbursement Form Reader`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `initSectionEditor()` (e.g. with `addNewPageWith3Sections()` and `refreshCompletionPanel()`) actually correct?**
  _`initSectionEditor()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ui-reasoning.csv`, `design-system/MASTER.md`, `design-system/pages/` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Section Editor & Rich Text` be split into smaller, more focused modules?**
  _Cohesion score 0.13174603174603175 - nodes in this community are weakly interconnected._
- **Why does `initSectionEditor()` connect `Section Editor & Rich Text` to `App Lifecycle & State Store`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `Build Config & Export Deps` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `initDownloadMenu()` connect `Download Menu & Page Export` to `App Lifecycle & State Store`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._