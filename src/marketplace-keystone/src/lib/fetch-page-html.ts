import "server-only";

export async function fetchPageHtml(
  pageId: string,
  tenantId: string,
  maxLength = 8000
): Promise<string> {
  if (!pageId || !tenantId) {
    console.warn("fetchPageHtml: missing pageId or tenantId", {
      pageId,
      tenantId,
    });
    return "";
  }

  try {
    const url = `${process.env.BACKEND_URL}/api/html`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page_id: pageId, tenant_id: tenantId }),
    });

    if (!response.ok) {
      console.error(
        `fetchPageHtml: backend returned ${response.status}`,
        await response.text()
      );
      return "";
    }

    const data = await response.json();
    const html = data.html || "";
    return html.substring(0, maxLength);
  } catch (error) {
    console.error("fetchPageHtml: failed to fetch page HTML:", error);
    return "";
  }
}
