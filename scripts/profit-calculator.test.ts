import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateProfit,
  type ProfitCalculatorInput,
} from "../src/lib/profit-calculator";

const exampleInput: ProfitCalculatorInput = {
  ordersSent: 200,
  averagePriceIqd: 35_000,
  averageCostIqd: 18_000,
  deliveryPayer: "customer",
  deliveryFeeIqd: 5_000,
  returnRatePercent: 15,
  returnFeeIqd: 5_000,
  adSpend: 300,
  adCurrency: "USD",
  usdRate: 1_450,
  otherCostsIqd: 200_000,
};

function closeTo(actual: number, expected: number, tolerance = 0.0001) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test("calculates the brief's example in Iraqi dinars", () => {
  const result = calculateProfit(exampleInput);

  assert.equal(result.deliveredOrders, 170);
  assert.equal(result.returnedOrders, 30);
  assert.equal(result.revenueIqd, 5_950_000);
  assert.equal(result.costOfGoodsIqd, 3_060_000);
  assert.equal(result.deliveryCostIqd, 0);
  assert.equal(result.returnLossIqd, 150_000);
  assert.equal(result.adSpendIqd, 435_000);
  assert.equal(result.otherCostsIqd, 200_000);
  assert.equal(result.totalCostsIqd, 3_845_000);
  assert.equal(result.netProfitIqd, 2_105_000);
  closeTo(result.netMarginPercent, 2_105_000 / 5_950_000 * 100);
  closeTo(result.profitPerDeliveredOrderIqd, 2_105_000 / 170);
  closeTo(result.adCostPerDeliveredOrderIqd, 435_000 / 170);
});

test("charges delivery only when the seller pays", () => {
  const result = calculateProfit({
    ...exampleInput,
    deliveryPayer: "seller",
  });

  assert.equal(result.deliveryCostIqd, 850_000);
  assert.equal(result.netProfitIqd, 1_255_000);
});

test("handles zero orders without dividing by zero", () => {
  const result = calculateProfit({
    ...exampleInput,
    ordersSent: 0,
    adSpend: 0,
    otherCostsIqd: 0,
  });

  assert.equal(result.deliveredOrders, 0);
  assert.equal(result.returnedOrders, 0);
  assert.equal(result.netProfitIqd, 0);
  assert.equal(result.netMarginPercent, 0);
  assert.equal(result.profitPerDeliveredOrderIqd, 0);
  assert.equal(result.adCostPerDeliveredOrderIqd, 0);
});

test("converts IQD ad spend without applying the USD rate", () => {
  const result = calculateProfit({
    ...exampleInput,
    adSpend: 120_000,
    adCurrency: "IQD",
  });

  assert.equal(result.adSpendIqd, 120_000);
});

test("rejects invalid return rates and negative money values", () => {
  assert.throws(
    () => calculateProfit({ ...exampleInput, returnRatePercent: 51 }),
    /returnRatePercent/u,
  );
  assert.throws(
    () => calculateProfit({ ...exampleInput, averageCostIqd: -1 }),
    /averageCostIqd/u,
  );
});
