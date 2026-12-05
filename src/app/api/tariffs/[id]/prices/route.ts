import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { listTariffPrices, setTariffPrices, tariffPricesInput } from "@/lib/server/tariffs";

type Ctx = { params: Promise<{ id: string }> };

// GET: every treatment with its price in this tariff.
export const GET = withClinic<Ctx>(null, async (_req, { clinicId }, { params }) => {
  const prices = await listTariffPrices(clinicId, (await params).id);
  return prices ? NextResponse.json(prices) : notFound();
});

// PUT [{ treatmentId, price }]: price sets an override, null returns to the list price.
export const PUT = withClinic<Ctx>("settings", async (req, { clinicId }, { params }) => {
  const prices = await setTariffPrices(clinicId, (await params).id, tariffPricesInput.parse(await req.json()));
  return prices ? NextResponse.json(prices) : notFound();
});
