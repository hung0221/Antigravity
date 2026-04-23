# 俄羅斯方塊開發完成

這份文件總結了根據您的要求（彩色主題、純 HTML/CSS/JS）所開發的俄羅斯方塊遊戲。

## 遊戲展示

![遊戲遊玩過程](./tetris_gameplay.webp)

## 完成的項目

1. **[`index.html`](./index.html)**
   - 建立了遊戲的 DOM 架構，包含主畫布 (`canvas#game-board`) 以及側邊欄 (`canvas#next-piece`、分數、等級與控制按鈕)。
   - 載入了 Google 字體 (`Outfit`) 以提升介面的現代感。

2. **[`style.css`](./style.css) (彩色主題)**
   - 實作了明亮、乾淨的背景 (`#fdfbf7` 加上網格紋理)。
   - 遊戲標題使用了漸層色彩 (Linear Gradient)。
   - 為各個 Tetromino 俄羅斯方塊設定了鮮豔的專屬顏色（Cyan, Blue, Orange, Yellow, Green, Purple, Red）。

3. **[`script.js`](./script.js) (遊戲核心邏輯)**
   - 實作了完整的遊戲迴圈 (`requestAnimationFrame`)。
   - 完成了 7 種方塊的定義、旋轉邏輯（包含踢牆機制 Wall Kick）。
   - 實作了滿行消除、計分系統與等級提升（速度加快）。
   - 支援鍵盤操作：
     - `↑`：旋轉
     - `←` `→`：左右移動
     - `↓`：加速下落
     - `空白鍵`：直接落下 (Hard Drop)
   - 實作了開始、暫停與重新開始功能。
