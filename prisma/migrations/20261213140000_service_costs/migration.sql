-- Service costs from the confirmed statement (editable in the app; 12% tax is calculated separately)
INSERT OR IGNORE INTO "CommonCost" ("id", "name", "amount", "quantity", "startDate", "createdAt") VALUES
  ('service_gsk_first', 'GSK 구독료 (첫번째 샵 · 선납 면제 중, 정상 $150)', 0, 1, '2026-12-01', '2026-12-01T00:00:01.000+00:00'),
  ('service_gsk_more', 'GSK 구독료 (2번째+ 샵 · 총 매출의 5%)', 74.97, 1, '2026-12-01', '2026-12-01T00:00:02.000+00:00'),
  ('service_accountant', '회계사 비용 (매출 구간별 비율)', 81.70, 1, '2026-12-01', '2026-12-01T00:00:03.000+00:00');
