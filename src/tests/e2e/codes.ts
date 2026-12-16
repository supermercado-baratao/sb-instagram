// A reused e2e server keeps its data, so each run needs codes it never saw. Codes are digits only
// (#157), and 14 is a length no EAN has, so the code stays internal and is never looked up in the
// catalog. The variant tells apart the codes of one test
export const getTestCode = (stamp: number, variant = 0) => {
  const prefix = String(variant + 1)
  return `${prefix}${String(stamp).slice(-(14 - prefix.length))}`
}
