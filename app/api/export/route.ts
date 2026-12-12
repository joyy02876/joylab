import { getExportData } from "@/lib/data";

export async function GET() {
  const data = await getExportData();
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="joylab-export-${stamp}.json"`,
    },
  });
}
