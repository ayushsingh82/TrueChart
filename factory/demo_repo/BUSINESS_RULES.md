# Business rules

These rules apply to every number shown on the dashboard.

1. **Only completed orders count.** Orders with `status != "completed"` are ignored.
2. **Net revenue = `amount - refund_amount`.** A missing (`NaN`) `refund_amount` means there was no refund.
3. **Report revenue in INR.** Convert each order with `FX_TO_INR` in `dashboard/config.py`.
4. **Months are store-local.** Bucket orders by `LOCAL_TZ` (see `dashboard/config.py`), not by UTC.
5. **Bar charts start at zero.** The y-axis of a bar chart must include 0.
6. **Label axes with units.** For example `Net revenue (INR)`.
7. **Use a linear y-axis.** If a chart must use a log scale, say so in the axis label, for example `Net revenue (INR, log scale)`.
8. **`build_chart(df, spec)` returns a `matplotlib.figure.Figure`.** It must not call `plt.show()`.
