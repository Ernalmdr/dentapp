import { withErrors } from "@/lib/server/api";
import { requireAgent } from "@/lib/server/xray-agents";

/** The connection agent's hourly sign of life; 401 once the clinic has disconnected the computer. */
export const GET = withErrors(async (req) => {
  await requireAgent(req.headers);
  return new Response(null, { status: 204 });
});
