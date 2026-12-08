USE `credit_demo_v12`;
SELECT COUNT(*) AS record_count,
       SUM(CASE WHEN JSON_VALID(payload) = 0 THEN 1 ELSE 0 END) AS invalid_json_count
FROM `records`;
SELECT kind, COUNT(*) AS record_count FROM `records` GROUP BY kind ORDER BY kind;
SELECT JSON_LENGTH(JSON_EXTRACT(payload, '$.leads')) AS leads,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.applications')) AS applications,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.products')) AS products,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.loans')) AS loans,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.repayments')) AS repayments,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.genericDocuments')) AS module_records
FROM `records` WHERE kind = 'legacy' AND id = 'state';
