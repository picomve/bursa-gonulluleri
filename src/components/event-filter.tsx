"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { filterHref, SEARCH_MAX, type EventFilter as Filter } from "@/lib/filtre";
import { Field } from "./form-bits";

type Props = { filter: Filter; months: { value: string; label: string }[] };

/** Seçimler adres çubuğunda durur; JavaScript yüklenmese de form GET ile çalışır. */
export function EventFilter({ filter, months }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(filter);

  // Geri tuşu ya da "Filtreleri temizle" adresi değiştirince kutular da ona uyar.
  const href = filterHref(filter);
  const [shownHref, setShownHref] = useState(href);
  if (shownHref !== href) {
    setShownHref(href);
    setValues(filter);
  }

  const apply = (next: Filter) => {
    setValues(next);
    const target = filterHref(next);
    if (target !== href) startTransition(() => router.push(target, { scroll: false }));
  };

  return (
    <form
      action="/"
      role="search"
      aria-label="Etkinliklerde ara"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        apply(values);
      }}
      className="mb-6 grid grid-cols-[1fr_auto] items-end gap-x-3 gap-y-4 sm:grid-cols-[1fr_auto_13rem]"
    >
      <Field label="Etkinlik ara" name="ara">
        <input
          id="ara"
          name="ara"
          type="search"
          className="alan min-h-12"
          placeholder="Başlık ya da buluşma yeri"
          maxLength={SEARCH_MAX}
          value={values.ara}
          onChange={(event) => setValues({ ...values, ara: event.target.value })}
        />
      </Field>
      <button className="dugme min-h-12">Ara</button>
      <div className="col-span-2 sm:col-span-1">
        <Field label="Ay" name="ay">
          <select
            id="ay"
            name="ay"
            className="alan min-h-12"
            value={values.ay}
            onChange={(event) => apply({ ...values, ay: event.target.value })}
          >
            <option value="">Tüm aylar</option>
            {months.map((month) => (
              <option key={month.value} value={month.value}>{month.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <label className="col-span-full inline-flex min-h-11 cursor-pointer items-center gap-3 justify-self-start font-medium">
        <input
          type="checkbox"
          name="yer"
          value="1"
          className="size-5 accent-cini"
          checked={values.yer}
          onChange={(event) => apply({ ...values, yer: event.target.checked })}
        />
        Yalnızca yeri olanlar
      </label>
    </form>
  );
}
