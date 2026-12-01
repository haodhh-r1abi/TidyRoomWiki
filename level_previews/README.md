# Ảnh preview 200 level — Tidy Room 86

Ảnh **dựng lại** từ file level đã giải mã (`assets/Levels/level_*.bytes`, định dạng TRLV) và sprite trong APK: nền `Resources/roombackgrounds`,
món `Resources/roomitems/<Type-Variant>` đặt đúng X/Y, ScaleX/ScaleY (âm = lật), Angle và thứ tự lớp (món sau nằm trên). Không phải ảnh chụp máy:
không có HUD, giỏ, khay, và game có thể lật phòng lúc chạy (`FlipMask`).

| Thư mục | Kích thước | Nội dung |
|---|---|---|
| `full/` | độ phân giải gốc của nền: 1440 × 1560 (197 level), 1220 hoặc 1461 × 1560 (3 level) | Phòng lúc bắt đầu level |
| `cover/` | 1000 px | Như trên, phủ màu theo luật «bị che» lúc bắt đầu: **xanh = lấy được ngay**, **đỏ = bị che** |
| `web/` | 520 px | Bản dùng trên wiki |
| `thumb/` | 128 px | Thu nhỏ cho bảng / lưới |

`manifest.json` / `manifest.tsv`: một dòng mỗi level, đường dẫn 4 ảnh và chỉ số chính
(`items`, `orders`, `types`, `time_s`, `free0_pct` % món lấy được lúc đầu, `search_free` món lấy được : món cần lấy được,
`dr_mean` món còn : món đúng loại, `buried_pct` % món bị phủ ≥ 50%, `layers` số lớp chồng TB, `ord_short` số đơn thiếu món lấy được, `sim_stuck` lượt phải đào và `sim_tray_max` khay đầy nhất khi mô phỏng, `sim_pass` qua với 5 ô, `est` độ khó ước lượng 0–100 — suy luận).
Đủ ~80 cột: `appendix/levelbook.tsv`, giải thích cột: `TidyRoom_Levels.xlsx` (tab «Định nghĩa cột») hoặc trang «Danh sách level» trên wiki.

Luật «bị che» (`RoomGeometry.IsCovered`): món bị che nếu (a) có món vẽ sau nằm ≥ 50% diện tích của chính nó lên món này (`CoverOwn` 0,5),
hoặc (b) ≥ 4,5% diện tích món nằm dưới các món vẽ sau, chỉ tính món phủ ≥ 1% (`CoverTotal` 0,045, `CoverEach` 0,01); lưới 40 × 40 trên khung bao,
đa giác từ `RoomItemShapes.json`.

Dựng lại: `python tools/tr_level_previews.py` (từ `GameDesign/`; ảnh có sẵn được giữ, `--force` để vẽ lại, `--manifest-only` chỉ ghi manifest).
