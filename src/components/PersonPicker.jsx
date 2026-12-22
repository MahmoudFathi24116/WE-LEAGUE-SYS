import React, { useMemo, useState } from "react";

export default function PersonPicker({
  name,
  label,
  options,
  value,
  onChange,
  placeholder = "ابحث بالاسم...",
  disabled = false,
  required = false,
}) {
  const [query, setQuery] = useState("");
  const selected = options.find((option) => option.id === value);
  const visibleOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options.slice(0, 12);
    return options
      .filter((option) =>
        `${option.label} ${option.detail || ""}`
          .toLowerCase()
          .includes(normalized),
      )
      .slice(0, 12);
  }, [options, query]);

  function selectOption(option) {
    onChange(option.id);
    setQuery("");
  }

  return (
    <div className="person-picker">
      {label && <label>{label}</label>}
      <input
        type="search"
        className="form-control"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
      />
      <input
        type="hidden"
        name={name}
        value={value || ""}
        required={required}
      />
      {selected && (
        <div className="selection-summary">
          <strong>{selected.label}</strong>
          {selected.detail && <span>{selected.detail}</span>}
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onChange("")}
          >
            تغيير
          </button>
        </div>
      )}
      {!selected && query && !disabled && (
        <div className="person-picker-results">
          {visibleOptions.map((option) => (
            <button
              type="button"
              key={option.id}
              onClick={() => selectOption(option)}
            >
              <strong>{option.label}</strong>
              {option.detail && <span>{option.detail}</span>}
            </button>
          ))}
          {visibleOptions.length === 0 && (
            <p className="person-picker-empty">لا توجد نتائج مطابقة.</p>
          )}
        </div>
      )}
    </div>
  );
}
