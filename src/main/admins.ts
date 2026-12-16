// UUID Minecraft (sans tirets ou avec, peu importe) des admins autorisés à activer le mode dev.
// Trouver un UUID : https://mcuuid.net ou dans le profil affiché par le launcher.
export const ADMIN_UUIDS: string[] = [
  // 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
  '20312d21-09e6-4354-82e2-d35d78d6cf0d', // Nattom_1207
]

export function isAdminUuid(uuid: string | undefined): boolean {
  if (!uuid) return false
  const norm = (u: string): string => u.replace(/-/g, '').toLowerCase()
  return ADMIN_UUIDS.some((a) => norm(a) === norm(uuid))
}
