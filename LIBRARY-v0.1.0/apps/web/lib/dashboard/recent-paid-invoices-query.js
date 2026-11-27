export function buildRecentPaidInvoicesQuery(ownerId) {
  return {
    where: { ownerId, status: "paid" },
    orderBy: [{ issuedOn: "desc" }, { id: "desc" }],
    take: 6,
    select: { id: true, number: true, client: true, amount: true, issuedOn: true, status: true },
  };
}
