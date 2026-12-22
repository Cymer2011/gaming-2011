export function ownsRecord(userId, record) {
  return Boolean(userId && record?.userId && userId === record.userId);
}
