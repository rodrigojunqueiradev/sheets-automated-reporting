"""Generate data/sales_data.csv: 12 months of synthetic daily sales lines.

Fictitious products and values, fixed seed 42, reproducible. Seasonality:
Nov/Dec peak, Jan/Feb dip, weekend dip, and a mild upward trend, so the
monthly report chart has a realistic shape.
"""
from __future__ import annotations

import random
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

SEED = 42
START = date(2025, 7, 1)
DAYS = 365
TARGET_ROWS = 2_000

MONTH_FACTOR = {1: 0.75, 2: 0.80, 3: 0.95, 4: 1.00, 5: 1.05, 6: 1.00,
                7: 0.95, 8: 0.90, 9: 1.00, 10: 1.10, 11: 1.45, 12: 1.60}
WEEKDAY_FACTOR = {0: 1.05, 1: 1.05, 2: 1.00, 3: 1.00, 4: 0.95, 5: 0.85, 6: 0.80}

CATALOG = {
    "Electronics": [("Wireless Earbuds", 59.9), ("Bluetooth Speaker", 39.9),
                    ("Smartwatch", 129.9), ("USB-C Hub", 34.9)],
    "Home & Kitchen": [("French Press", 24.9), ("Air Fryer", 89.9),
                       ("Electric Kettle", 32.9), ("Knife Set", 54.9)],
    "Sports & Outdoors": [("Yoga Mat", 21.9), ("Resistance Bands", 15.9),
                          ("Insulated Bottle", 18.9), ("Trail Backpack", 64.9)],
    "Beauty": [("Vitamin C Serum", 27.9), ("Hair Dryer", 49.9),
               ("Sunscreen SPF50", 16.9), ("Makeup Brush Set", 29.9)],
    "Office Supplies": [("Ergonomic Mouse", 25.9), ("Desk Lamp LED", 31.9),
                        ("Notebook A5", 8.9), ("Monitor Stand", 42.9)],
}
REGIONS = ["North", "South", "East", "West"]


def main() -> None:
    rng = random.Random(SEED)
    products = [(name, category, price)
                for category, items in CATALOG.items()
                for name, price in items]

    day_weights = []
    for d in range(DAYS):
        day = START + timedelta(days=d)
        trend = 1.0 + 0.12 * d / DAYS
        day_weights.append(MONTH_FACTOR[day.month] * WEEKDAY_FACTOR[day.weekday()] * trend)

    rows = []
    for _ in range(TARGET_ROWS):
        d = rng.choices(range(DAYS), weights=day_weights)[0]
        day = START + timedelta(days=d)
        name, category, price = rng.choice(products)
        units = rng.choices([1, 2, 3, 4, 5, 8, 10], weights=[30, 25, 18, 12, 8, 4, 3])[0]
        revenue = round(units * price * rng.uniform(0.95, 1.05), 2)
        rows.append({
            "date": day.isoformat(),
            "product": name,
            "category": category,
            "region": rng.choice(REGIONS),
            "units": units,
            "revenue": revenue,
        })

    df = pd.DataFrame(rows).sort_values("date").reset_index(drop=True)
    out = Path("data")
    out.mkdir(exist_ok=True)
    df.to_csv(out / "sales_data.csv", index=False, lineterminator="\n")

    monthly = df.assign(month=df["date"].str[:7]).groupby("month")["revenue"].sum().round(0)
    print(f"Wrote data/sales_data.csv: {len(df)} rows, {df['date'].min()} to {df['date'].max()}")
    print("Monthly revenue:", " ".join(f"{int(v)}" for v in monthly.values))


if __name__ == "__main__":
    main()
