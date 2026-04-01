# Snake-114 逆向規格書（Specification）

版本：v1.0  
日期：2026-04-01  
來源：依現有程式碼（`index.html`、`main.js`、`style.css`）逆向整理

---

## 1. 目標與範圍

本規格定義 `Snake-114` 的 **目前可運作行為**，作為後續維護與穩定化依據。

- 遊戲類型：經典貪食蛇（網格移動）
- 視覺風格：黑底白蛇紅食物（極簡終端風）
- 控制方式：鍵盤方向鍵 + Start/Pause 按鈕
- 地圖特性：邊界穿越（Wrap Around）

> 創意定位：`Snake-114` 採「環形宇宙」規則，蛇穿越邊界時從對側出現，形成連續空間玩法。

---

## 2. 系統介面與畫面構成

### 2.1 HTML 結構

- `#gameBoard`：遊戲主棋盤容器
- `#controls`：控制列
  - `#startBtn`：開始 / 重新開始
  - `#pauseBtn`：暫停 / 繼續
  - `#score`：分數顯示，格式 `Score: <number>`

### 2.2 視覺規格（CSS）

- 棋盤尺寸：`600 x 600 px`
- 網格：`30 x 30`，每格為 `.cell`
- 蛇：`.snake`（白色）
- 食物：`.food`（紅色）
- 背景：黑色系

---

## 3. 核心資料結構

### 3.1 常數與全域狀態

- `GRID_SIZE = 30`
- `snake: Array<{x:number, y:number}>`
  - `snake[0]` 為蛇頭
- `direction: {x:number, y:number}`
  - 本次 tick 實際移動方向
- `nextDirection: {x:number, y:number}`
  - 下一次 tick 要套用方向（避免輸入抖動）
- `food: {x:number, y:number}`
- `score: number`
- `speed: number`（毫秒，越小越快）
- `gameInterval: number | null`
- `isRunning: boolean`

### 3.2 物件複製策略（Spread Operator）

程式使用展開運算子複製方向物件，避免共用參考造成副作用：

- `direction = { ...nextDirection }`
- `nextDirection = { ...direction }`

---

## 4. 功能規格（需求編號 + 驗收條件）

### FR-001 地圖繪製

**描述**：初始化時建立 `30 x 30` 共 900 格的網格。  
**驗收條件**：
1. 呼叫 `initBoard()` 後，`#gameBoard` 內存在 900 個 `.cell`。
2. 每個 cell 具 `data-x`、`data-y` 座標屬性（範圍 `0~29`）。

---

### FR-002 資料結構一致性

**描述**：蛇、食物、方向均以 `{x,y}` 座標描述。  
**驗收條件**：
1. 蛇身陣列第一個元素永遠視為蛇頭。
2. 每次更新先算新蛇頭，再 `unshift` 到陣列前端。

---

### FR-003 方向鍵移動

**描述**：玩家可用方向鍵控制蛇頭方向。  
**驗收條件**：
1. 接受 `ArrowUp/Down/Left/Right`。
2. 不可 180 度反向（例如向右時不可立刻向左）。
3. 方向改變寫入 `nextDirection`，於下一個 tick 生效。

---

### FR-004 食物生成

**描述**：食物隨機生成在網格內。  
**驗收條件**：
1. `food.x`、`food.y` 皆為 `0~29`。
2. 畫面上最多顯示一顆食物。

> 備註：目前版本未限制「食物不可生成在蛇身上」，屬已知可優化項。

---

### FR-005 吃到食物成長

**描述**：蛇頭碰到食物時加分並變長。  
**驗收條件**：
1. 分數 `score += 1`，UI 同步更新。
2. 本 tick 不移除蛇尾（長度 +1）。
3. 重新生成新食物。
4. 遊戲加速：`speed = max(10, speed - 2)`，並重啟 interval 套用新速度。

---

### FR-006 自撞死亡

**描述**：蛇頭移動到任何蛇身座標即遊戲結束。  
**驗收條件**：
1. 偵測到碰撞時停止主迴圈。
2. `isRunning = false`。
3. 顯示 `Game Over` 提示。

---

### FR-007 邊界行為（環形地圖）

**描述**：超出邊界時從對側回到地圖內。  
**驗收條件**：
1. `x < 0` 轉為 `29`；`x >= 30` 轉為 `0`。
2. `y < 0` 轉為 `29`；`y >= 30` 轉為 `0`。

---

### FR-008 重新開始按鈕

**描述**：按下 Start 後重設整局狀態。  
**驗收條件**：
1. 清除舊 interval，避免重複計時器。
2. 蛇重設為長度 3（向右）。
3. 分數重設為 0、速度重設為 200ms。
4. 重建棋盤並重新啟動主迴圈。

---

### FR-009 暫停遊戲

**描述**：Pause 按鈕切換暫停/繼續。  
**驗收條件**：
1. 遊戲進行中按 Pause：清除 interval，畫面凍結。
2. 再按一次：以當前 `speed` 恢復 interval。
3. 遊戲未開始或已結束時，Pause 不產生副作用。

---

## 5. 遊戲流程（狀態機）

- `Idle`（初始）
  - 已建立棋盤、尚未啟動 loop
- `Running`
  - 週期執行：`update()` → `draw()`
- `Paused`
  - interval 停止，狀態資料保留
- `GameOver`
  - 偵測自撞後停止，需按 Start 重開

狀態轉移：
- `Idle -> Running`：按 Start
- `Running <-> Paused`：按 Pause
- `Running -> GameOver`：自撞
- `GameOver -> Running`：按 Start

---

## 6. 主要演算法說明

1. 讀取輸入：方向鍵更新 `nextDirection`
2. 套用方向：`direction = {...nextDirection}`
3. 計算新頭：`newHead = wrapPosition(head + direction)`
4. 碰撞判斷：若撞到蛇身 -> 結束
5. 推進蛇身：`snake.unshift(newHead)`
6. 吃食物判斷：
   - 有吃到：加分、重生食物、加速
   - 沒吃到：`snake.pop()` 維持長度
7. 重繪：清空蛇/食物 class，再繪食物與蛇

---

## 7. 穩定性定義（Done Criteria）

當下列條件全部成立，視為「程式碼穩定」：

1. 連續遊玩 3 分鐘無例外錯誤（Console 無 uncaught error）。
2. Start 連按 10 次不會產生多重 interval 疊加。
3. Pause/Resume 連續切換 20 次，蛇位置與速度行為一致。
4. 分數與蛇長度符合「每吃 1 顆 +1 分 +1 節」。
5. 自撞必定結束，且可透過 Start 正常重開。

---

## 8. 已知限制與後續建議（不影響現行規格）

1. 食物可能生成在蛇身上（建議補「避開蛇身」邏輯）。
2. Game Over 使用 `alert`，可改為非阻塞 UI 訊息。
3. 可新增「目前狀態文字（Running/Paused/GameOver）」提升可觀測性。

---

## 9. 與需求清單對照

- [x] 根據專案程式碼撰寫規格書
- [x] 資料結構
- [x] 地圖繪製
- [x] 方向鍵移動
- [x] 產生食物
- [x] 吃食物變長
- [x] 吃到自己會死
- [x] 重新開始按鈕
- [x] 暫停遊戲
- [x] 轉成 `.md` 檔案

---

## 10. Planning with agents in VS Code（執行紀錄）

本次規格產出流程：
1. 讀取現有檔案與 UI 元件
2. 逆向核心資料模型與遊戲迴圈
3. 將行為轉換為可驗收的 FR 條列
4. 補齊穩定性判準（Done Criteria）

此流程可作為後續每次功能改版的標準模板。
