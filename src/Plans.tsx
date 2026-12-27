import { useState } from "react";
import { View } from "react-native";
import { useBook } from "./context";
import { positive, range, report } from "./ledger";
import {
  Button,
  colorForCategory,
  colors,
  EmptyState,
  Field,
  go,
  pale,
  Pick,
  Row,
  s,
  Section,
  Segmented,
  StepHeader,
  useAction,
} from "./ui";
import { ArrowLeft, ChevronRight, Percent, Target } from "lucide-react-native";
export function Budget() {
  const { b, save, show } = useBook(),
    { error, run } = useAction();
  const [period, P] = useState("Month"),
    [category, C] = useState("All"),
    [limit, L] = useState(""),
    [warning, W] = useState("80"),
    [bStep, setBStep] = useState(0),
    [composer, setComposer] = useState(b.budgets.length > 0);
  const others = b.budgets.filter(
    (x) => x.category !== category || x.period !== period,
  );
  return (
    <>
      {!b.budgets.length && !composer && (
        <EmptyState
          icon={Target}
          title="No budgets yet"
          description="Set a spending limit for a category and track how much remains each day, week or month."
          actionLabel="Set a budget"
          onAction={() => setComposer(true)}
        />
      )}
      {b.budgets.map((x) => {
        const { start, end } = range(x.period),
          spent = report(b, start, end, x.category).expenses,
          ratio = spent / x.limit;
        return (
          <View style={s.card} key={x.period + x.category}>
            <Row
              dot={
                x.category === "All" ? colors.brandPrimary : colorForCategory(x.category)
              }
              title={x.category + " · " + x.period}
              sub={show(spent) + " of " + show(x.limit)}
              right={
                show(Math.abs(x.limit - spent)) +
                (ratio > 1 ? " over" : " left")
              }
              onPress={() =>
                go("Records", {
                  start,
                  end,
                  category: x.category,
                  type: "Spending",
                })
              }
            />
            <View style={{ backgroundColor: pale, borderRadius: 8 }}>
              <View
                style={{
                  height: 10,
                  width: (Math.min(ratio, 1) * 100 + "%") as `${number}%`,
                  backgroundColor:
                    ratio > 1
                      ? colors.statusDanger
                      : ratio >= x.threshold / 100
                        ? colors.statusWarning
                        : x.category === "All"
                          ? colors.brandPrimary
                          : colorForCategory(x.category),
                  borderRadius: 8,
                }}
              />
            </View>
            <Section
              title={
                Math.round(ratio * 100) +
                "% used" +
                (ratio >= x.threshold / 100 ? " · Limit warning" : "")
              }
              action="Remove"
              onPress={() =>
                save({ ...b, budgets: b.budgets.filter((y) => x !== y) })
              }
            />
          </View>
        );
      })}
      {(composer || b.budgets.length > 0) && (
        <>
          <Section title="Set or update a budget" />
          <StepHeader
            step={bStep}
            titles={["Period & category", "Limit & warning"]}
          />
          {bStep === 0 && (
            <>
              <Segmented
                label="Period"
                options={["Day", "Week", "Month"]}
                value={period}
                set={P}
              />
              <Pick options={["All", ...b.categories]} value={category} set={C} />
              <Button
                icon={ChevronRight}
                title="Continue"
                onPress={() => setBStep(1)}
              />
            </>
          )}
          {bStep === 1 && (
            <>
              <Button
                light
                icon={ArrowLeft}
                title="Back to period & category"
                onPress={() => setBStep(0)}
              />
              <Field
                label="Limit in GHS"
                placeholder="e.g. 600"
                icon={Target}
                numeric
                value={limit}
                set={L}
              />
              <Field
                label="Warn at (%)"
                placeholder="80 = warn at 80% of the limit"
                icon={Percent}
                numeric
                value={warning}
                set={W}
              />
              {error}
              <Button
                icon={Target}
                title="Save budget"
                onPress={() =>
                  run(() => {
                    if (!(+warning > 0 && +warning <= 100))
                      throw Error("Use a threshold between 1 and 100.");
                    save({
                      ...b,
                      budgets: [
                        {
                          period,
                          category,
                          limit: positive(limit),
                          threshold: +warning,
                        },
                        ...others,
                      ],
                    });
                    L("");
                    setBStep(0);
                  })
                }
              />
            </>
          )}
        </>
      )}
    </>
  );
}
