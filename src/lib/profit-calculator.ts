export type DeliveryPayer = "customer" | "seller";
export type AdCurrency = "IQD" | "USD";

export type ProfitCalculatorInput = {
  ordersSent: number;
  averagePriceIqd: number;
  averageCostIqd: number;
  deliveryPayer: DeliveryPayer;
  deliveryFeeIqd: number;
  returnRatePercent: number;
  returnFeeIqd: number;
  adSpend: number;
  adCurrency: AdCurrency;
  usdRate: number;
  otherCostsIqd: number;
};

export type ProfitCalculation = {
  deliveredOrders: number;
  returnedOrders: number;
  revenueIqd: number;
  costOfGoodsIqd: number;
  deliveryCostIqd: number;
  returnLossIqd: number;
  adSpendIqd: number;
  otherCostsIqd: number;
  totalCostsIqd: number;
  netProfitIqd: number;
  netMarginPercent: number;
  profitPerDeliveredOrderIqd: number;
  adCostPerDeliveredOrderIqd: number;
};

function assertNonNegativeFinite(name: string, value: number) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number.`);
  }
}

export function calculateProfit(
  input: ProfitCalculatorInput,
): ProfitCalculation {
  assertNonNegativeFinite("ordersSent", input.ordersSent);
  assertNonNegativeFinite("averagePriceIqd", input.averagePriceIqd);
  assertNonNegativeFinite("averageCostIqd", input.averageCostIqd);
  assertNonNegativeFinite("deliveryFeeIqd", input.deliveryFeeIqd);
  assertNonNegativeFinite("returnFeeIqd", input.returnFeeIqd);
  assertNonNegativeFinite("adSpend", input.adSpend);
  assertNonNegativeFinite("usdRate", input.usdRate);
  assertNonNegativeFinite("otherCostsIqd", input.otherCostsIqd);

  if (!Number.isSafeInteger(input.ordersSent)) {
    throw new RangeError("ordersSent must be a safe integer.");
  }
  if (
    !Number.isFinite(input.returnRatePercent) ||
    input.returnRatePercent < 0 ||
    input.returnRatePercent > 50
  ) {
    throw new RangeError("returnRatePercent must be between 0 and 50.");
  }
  if (input.adCurrency !== "IQD" && input.adCurrency !== "USD") {
    throw new RangeError("adCurrency must be IQD or USD.");
  }
  if (input.deliveryPayer !== "customer" && input.deliveryPayer !== "seller") {
    throw new RangeError("deliveryPayer must be customer or seller.");
  }
  if (input.adCurrency === "USD" && input.usdRate <= 0) {
    throw new RangeError("usdRate must be greater than zero when using USD.");
  }

  const returnRate = input.returnRatePercent / 100;
  const deliveredOrders = input.ordersSent * (1 - returnRate);
  const returnedOrders = input.ordersSent * returnRate;
  const revenueIqd = deliveredOrders * input.averagePriceIqd;
  const costOfGoodsIqd = deliveredOrders * input.averageCostIqd;
  const deliveryCostIqd =
    input.deliveryPayer === "seller"
      ? deliveredOrders * input.deliveryFeeIqd
      : 0;
  const returnLossIqd = returnedOrders * input.returnFeeIqd;
  const adSpendIqd =
    input.adCurrency === "USD" ? input.adSpend * input.usdRate : input.adSpend;
  const totalCostsIqd =
    costOfGoodsIqd +
    deliveryCostIqd +
    returnLossIqd +
    adSpendIqd +
    input.otherCostsIqd;
  const netProfitIqd = revenueIqd - totalCostsIqd;
  const result = {
    deliveredOrders,
    returnedOrders,
    revenueIqd,
    costOfGoodsIqd,
    deliveryCostIqd,
    returnLossIqd,
    adSpendIqd,
    otherCostsIqd: input.otherCostsIqd,
    totalCostsIqd,
    netProfitIqd,
    netMarginPercent: revenueIqd ? (netProfitIqd / revenueIqd) * 100 : 0,
    profitPerDeliveredOrderIqd: deliveredOrders
      ? netProfitIqd / deliveredOrders
      : 0,
    adCostPerDeliveredOrderIqd: deliveredOrders
      ? adSpendIqd / deliveredOrders
      : 0,
  } satisfies ProfitCalculation;

  if (Object.values(result).some((value) => !Number.isFinite(value))) {
    throw new RangeError("Calculator result exceeds the supported range.");
  }

  return result;
}
