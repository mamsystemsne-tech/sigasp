import { Prisma } from "@prisma/client";

export function buildInvoiceItemRankingQuery(ownerId, monthStart, currentDate) {
  return Prisma.sql`
    SELECT
      line_item ->> 'description' AS description,
      SUM((line_item ->> 'quantity')::numeric)::text AS quantity,
      SUM((line_item ->> 'total')::numeric)::text AS revenue,
      COUNT(DISTINCT invoice.id)::int AS "invoiceCount"
    FROM invoices AS invoice
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(invoice.line_items) = 'array' THEN invoice.line_items
        ELSE '[]'::jsonb
      END
    ) AS line_item
    WHERE invoice.owner_id = ${ownerId}
      AND invoice.status = 'paid'
      AND invoice.issued_on >= ${monthStart}::date
      AND invoice.issued_on <= ${currentDate}::date
      AND jsonb_typeof(line_item) = 'object'
      AND jsonb_typeof(line_item -> 'description') = 'string'
      AND jsonb_typeof(line_item -> 'quantity') = 'number'
      AND jsonb_typeof(line_item -> 'total') = 'number'
    GROUP BY line_item ->> 'description'
    ORDER BY SUM((line_item ->> 'total')::numeric) DESC,
             SUM((line_item ->> 'quantity')::numeric) DESC,
             description ASC
    LIMIT 6
  `;
}
