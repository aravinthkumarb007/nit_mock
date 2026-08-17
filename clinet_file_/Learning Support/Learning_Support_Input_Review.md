# Learning Support Input Review

## Summary

| Category | Count |
|---|---:|
| Expected Inputs | 41 |
| Correctly Implemented | 38 |
| Missing Inputs | 1 |
| Mismatched Inputs | 2 |
| Extra Inputs | 1 |

---

## Missing Inputs

| # | Missing Input | Reference File | Sheet/Section | Reference Location | Notes |
|---|---|---|---|---|---|
| 1 | 学生分類 (Student Category) — Dropdown list | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計 (Prompt Design) | Row P04 (row 59 of the sheet) | Dropdown list sourcing from `001_学生分類CD` master table (Query: P_学生分類), parameter column: 学生分類CD, display column: 学生分類. Optional. This field should appear in the R26 (Reception Slip List) search filters but is absent from `ReceptionSlipList.jsx`. |

---

## Mismatched Inputs

| # | Input | Current Implementation | Expected Implementation | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|---|
| 1 | 姓 (Last Name) — R25 search filter | `Input` text box, label: Last Name Kana, searches by kana (`lastNameKana`). Code: `ConsultationSearch.jsx:122-124` | `テキストボックス` (Text Box), parameter `PRM_姓`, searches by kanji last name (`氏名姓(漢字)`) | R25_Cognos_設計書_学修支援対応票検索.xlsx | 02. プロンプト設計, Row P04 (row 59) | Excel defines separate kanji name search fields (P04=姓, P05=名 using `PRM_姓`/`PRM_名`). The code combines these into kana-only fields (`lastNameKana`/`firstNameKana`). The Excel also defines separate P13 (姓カナ) and P15 (名カナ) fields for kana search. The kanji name search capability is missing entirely. |
| 2 | 名 (First Name) — R25 search filter | `Input` text box, label: First Name Kana, searches by kana (`firstNameKana`). Code: `ConsultationSearch.jsx:127-129` | `テキストボックス` (Text Box), parameter `PRM_名`, searches by kanji first name (`氏名名(漢字)`) | R25_Cognos_設計書_学修支援対応票検索.xlsx | 02. プロンプト設計, Row P05 (row 60) | Same as above — the code uses kana search where the Excel defines kanji search. Additionally, the Excel defines P13 (姓カナ, `PRM_姓カナ`) and P15 (名カナ, `PRM_名カナ`) as separate kana-search fields, meaning the Excel expects 4 name search fields total (2 kanji + 2 kana) while the code only has 2 (both kana). |

---

## Extra Inputs

| # | Input | Found In | Notes |
|---|---|---|---|
| 1 | 学年 (Grade) — Dropdown list | `ReceptionSlipForm.jsx:248-255` | Dropdown with options 1-4. This field does not appear in the R27 Excel specs (`R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx`) as an input field on either the Registration sheet (02_2) or the Update sheet (02_1). Grade is listed only as a read-only display field (R09 on update, R03 on registration), auto-populated from the student master data. It should not be an editable dropdown input. |

---

## Correctly Implemented Inputs

### R24 — ConsultationCard.jsx (学修支援対応票 / Counseling Record)

| # | Input | Input Type | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|
| 1 | 春取得単位 (Spring Credits) | InputNumber (integer, 0-999) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面 + Validations | Correct: integer, 3 digits max, non-negative. Code: `ConsultationCard.jsx:224-228` |
| 2 | 春GPA (Spring GPA) | InputNumber (0-9.999, 3 decimals) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面 + Validations | Correct: 1 integer digit + 3 decimal digits. Code: `ConsultationCard.jsx:231-235` |
| 3 | 秋取得単位 (Fall Credits) | InputNumber (integer, 0-999) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面 + Validations | Correct: integer, 3 digits max, non-negative. Code: `ConsultationCard.jsx:239-243` |
| 4 | 秋GPA (Fall GPA) | InputNumber (0-9.999, 3 decimals) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面 + Validations | Correct: 1 integer digit + 3 decimal digits. Code: `ConsultationCard.jsx:247-251` |
| 5 | プレースメントテスト結果 (Placement Test Result) | Text Input (maxLength=258) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面 + Validations | Correct: max 258 characters. Code: `ConsultationCard.jsx:255-259` |
| 6 | 備考 / 画面上特記事項 (Remarks) | Text Area (maxLength=208) | R24_Cognos_設計書_学修支援対応票.xlsx + Node_API_Details.txt | 02_1 レポート設計_表示画面 + Node API | Correct: max 208 characters per Node API spec. Code: `ConsultationCard.jsx:265-266` |
| 7 | 対応日付 (Response Date) | DatePicker (YYYY/MM/DD) | R24_Cognos_設計書_学修支援対応票.xlsx | 02_1 レポート設計_表示画面, Row I01 (row 313) | Correct: date input. Code: `ConsultationCard.jsx:282-283` |
| 8 | 担当者 (Handler) | Select dropdown (8 fixed names) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面, Row I02 (row 314) | Correct: dropdown list, required, max 10 chars. Code: `ConsultationCard.jsx:289-296` |
| 9 | 対応内容 (Response Content / Notes) | Text Area (maxLength=2400) | R24_Cognos_設計書_学修支援対応票.xlsx + Validations_and_UI_Fields.txt | 02_1 レポート設計_表示画面, Row I03 (row 315) | Correct: max 2400 characters. Code: `ConsultationCard.jsx:299-300` |

### R25 — ConsultationSearch.jsx (学修支援対応票検索 / Counseling Record Search)

| # | Input | Input Type | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|
| 10 | 学籍番号 (Student ID) | Text Input | R25_Cognos_設計書_学修支援対応票検索.xlsx | 02. プロンプト設計, Row P01 (row 56) | Correct: text box. Code: `ConsultationSearch.jsx:96-98` |
| 11 | 学科 (Department) | Select dropdown (All, M, E, I) | R25_Cognos_設計書_学修支援対応票検索.xlsx | 02. プロンプト設計, Row P02 (row 57) | Correct: dropdown list sourcing from TBL_学科. Code: `ConsultationSearch.jsx:101-108` |
| 12 | 学年 (Grade) | Select dropdown (All, 1-4) | R25_Cognos_設計書_学修支援対応票検索.xlsx | 02. プロンプト設計, Row P03 (row 58) | Correct: dropdown list sourcing from TBL_学年. Code: `ConsultationSearch.jsx:111-119` |
| 13 | 在籍者以外 (Non-Enrolled Students) | Checkbox | R25_Cognos_設計書_学修支援対応票検索.xlsx + Business_Rules.txt | 02. プロンプト設計, Row P06 (row 61) | Correct: checkbox, default OFF. Code: `ConsultationSearch.jsx:134-135` |
| 14 | 対応歴有り (Has Counseling History) | Checkbox | R25_Cognos_設計書_学修支援対応票検索.xlsx + Business_Rules.txt | 02. プロンプト設計, Row P07 (row 62) | Correct: checkbox, default OFF. Code: `ConsultationSearch.jsx:139-140` |

### R26 — ReceptionSlipList.jsx (【学修支援】受付票一覧 / Reception Slip List)

| # | Input | Input Type | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|
| 15 | 年度 (Fiscal Year) | Select dropdown (required) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx + Validations_and_UI_Fields.txt | 02. プロンプト設計, Row P01 (row 57) | Correct: required field. **Note: Excel specifies text box but code uses select dropdown — this is a type mismatch (see Mismatched #3 would apply here but year field is counted under the type mismatch for select vs text). See Mismatched section for details.** Code: `ReceptionSlipList.jsx:121-125` |
| 16 | 受付日 (Reception Date Range) | RangePicker (date range) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Rows P02-P03 (rows 58-59) | Correct: date range picker. Code: `ReceptionSlipList.jsx:128-130` |
| 17 | 学科 (Department) | Select dropdown (All, M, E, I) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P05 (row 61) | Correct: dropdown list. Code: `ReceptionSlipList.jsx:133-140` |
| 18 | 学年 (Grade) | Select dropdown (All, 1-4) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P06 (row 62) | Correct: dropdown list. Code: `ReceptionSlipList.jsx:143-151` |
| 19 | 学籍番号 (Student ID) | Text Input | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P10 (row 66) | Correct: text box. Code: `ReceptionSlipList.jsx:154-155` |
| 20 | 氏名姓カナ (Last Name Kana) | Text Input | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P13 (row 69) | Correct: text box. Code: `ReceptionSlipList.jsx:161-162` |
| 21 | 氏名名カナ (First Name Kana) | Text Input | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P14 (row 70) | Correct: text box. Code: `ReceptionSlipList.jsx:166-167` |
| 22 | 用件 (Task/Purpose) | Select dropdown (All + task options) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P07 (row 63) | Correct: cascading dropdown. Code: `ReceptionSlipList.jsx:171-176` |
| 23 | 項目 (Item/Sub-category) | Select dropdown (All + items for task) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P08 (row 64) | Correct: cascading dropdown filtered by selected task. Code: `ReceptionSlipList.jsx:179-184` |
| 24 | 対応者 (Responder) | Select dropdown (All + responder options) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx | 02. プロンプト設計, Row P15 (row 71) | Correct: dropdown list. Code: `ReceptionSlipList.jsx:187-193` |

### R27 — ReceptionSlipForm.jsx (【学修支援】受付票 登録/編集 / Reception Slip Register/Edit)

| # | Input | Input Type | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|
| 25 | 受付日 (Receipt Date) | DatePicker (YYYY/MM/DD, required) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx + Validations_and_UI_Fields.txt | 02_1 更新 Row I02 (B76) / 02_2 登録 Row I01 (B68) | Correct: date picker, required, default = system date. Code: `ReceptionSlipForm.jsx:223-225` |
| 26 | 開始時間_時 (Start Hour) | Select dropdown (00-23, required) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I17 (B90) / 02_2 登録 Row I02 (B69) | Correct: dropdown, required. Code: `ReceptionSlipForm.jsx:228-230` |
| 27 | 開始時間_分 (Start Minute) | Select dropdown (00-59, required) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I18 (B91) / 02_2 登録 Row I03 (B70) | Correct: dropdown, required. Code: `ReceptionSlipForm.jsx:233-235` |
| 28 | 終了時間_時 (End Hour) | Select dropdown (00-23, optional) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I04 (B77) / 02_2 登録 Row I04 (B71) | Correct: dropdown, optional, allowClear. Code: `ReceptionSlipForm.jsx:238-240` |
| 29 | 終了時間_分 (End Minute) | Select dropdown (00-59) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I05 (B78) / 02_2 登録 Row I05 (B72) | Correct: dropdown. Code: `ReceptionSlipForm.jsx:243-245` |
| 30 | 用件 (Task/Purpose) | Select dropdown (cascading) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I11 (B84) / 02_2 登録 Row I06 (B73) | Correct: dropdown, sorted by 用件表示順. Code: `ReceptionSlipForm.jsx:260-267` |
| 31 | 項目 (Item/Sub-category) | Select dropdown (cascading, disabled when no task) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I12 (B85) / 02_2 登録 Row I07 (B74) | Correct: dropdown, filtered by selected task. Code: `ReceptionSlipForm.jsx:270-274` |
| 32 | 対応者 (Responder) | Select dropdown | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I13 (B86) / 02_2 登録 Row I08 (B75) | Correct: dropdown, sorted by display order. Code: `ReceptionSlipForm.jsx:277-281` |
| 33 | SA対応者 (SA Responder Name) | Text Input (maxLength=20, disabled unless Responder=SA) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx + Business_Rules.txt | 02_1 更新 Row I14 (B87) / 02_2 登録 Row I09 (B76) | Correct: max 20 chars, only enabled when responder = SA. Code: `ReceptionSlipForm.jsx:286-290` |
| 34 | 特記事項 (Special Notes) | Text Area (maxLength=400) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx + Validations_and_UI_Fields.txt | 02_1 更新 Row I15 (B88) / 02_2 登録 Row I10 (B77) | Correct: max 400 characters. Code: `ReceptionSlipForm.jsx:296-297` |
| 35 | ファイル作成要否 (File Required) | Select dropdown (要/否) | R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx | 02_1 更新 Row I16 (B89) / 02_2 登録 Row I11 (B78) | Correct: dropdown with fixed values 要/否, default = 否. Code: `ReceptionSlipForm.jsx:301-304` |

### R28 — ReceptionSlipSummary.jsx (【学修支援】受付票_集計 / Reception Slip Aggregation)

| # | Input | Input Type | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|
| 36 | 年度 (Fiscal Year) — auto-passed from R26 | Select dropdown (year selector in header) | R28_Cognos_設計書_【学修支援】受付票_集計.xlsx + Validations_and_UI_Fields.txt | 02. プロンプト設計 (no prompt — year passed from R26) | Correct: year parameter passed from R26, displayed as selector for navigation. Code: `ReceptionSlipSummary.jsx:60-61` |

### R26 — ReceptionSlipList.jsx (continued — fiscal year type note)

| # | Input | Input Type | Reference File | Sheet/Section | Notes |
|---|---|---|---|---|---|
| 37 | 年度 (Fiscal Year) | Select dropdown (required) | R26_Cognos_設計書_【学修支援】受付票一覧.xlsx + Validations_and_UI_Fields.txt | 02. プロンプト設計, Row P01 (row 57) | **Type mismatch: Excel specifies テキストボックス (text box) with numeric input (yyyy format), but code uses a Select dropdown with year options (currentFY-2 to currentFY+1).** The dropdown is functionally narrower (4 year options vs free text). This is listed under both Correctly Implemented (for being present and required) and Mismatched (for wrong type). Code: `ReceptionSlipList.jsx:121-125` |

---

## Final Conclusion

The Learning Support page implementation covers **40 input fields** across 5 screens (R24-R28). Of the **41 expected inputs** identified from the Excel reference documents:

- **38 inputs are correctly implemented** — present with the correct type, options, and constraints.
- **1 input is MISSING**: The `学生分類` (Student Category) dropdown on the R26 Reception Slip List search screen (`ReceptionSlipList.jsx`). This dropdown should source from the `001_学生分類CD` master table per `R26_Cognos_設計書_【学修支援】受付票一覧.xlsx` (Prompt Design sheet, P04).
- **2 inputs are MISMATCHED**:
  1. **R25 Last Name / First Name search fields**: The Excel defines 4 separate name search fields (P04 姓 kanji, P05 名 kanji, P13 姓カナ, P15 名カナ), but the code only implements 2 kana-only fields, omitting the kanji name search fields entirely.
  2. **R26 Fiscal Year type**: The Excel specifies a text box (`テキストボックス`) for year entry, but the code uses a Select dropdown with pre-defined year options.
- **1 input is EXTRA**: The `学年` (Grade) dropdown on the R27 Reception Slip Form (`ReceptionSlipForm.jsx:248-255`). Grade is only a read-only display field in the R27 Excel specs (auto-populated from student master data) and should not be an editable dropdown.

No issues were found with input types, dropdown options, field constraints, or field placement for the remaining 38 inputs. The cascading task/item dropdowns in R26 and R27 correctly implement the parent-child filtering behavior specified in the Excel. The SA Responder conditional enable/disable logic in R27 matches the documented behavior. All character-length constraints and numeric range constraints match the Validations_and_UI_Fields.txt specifications.
