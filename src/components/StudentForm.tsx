"use client";

import { useId, useState } from "react";
import { PROGRAMMES } from "@/config/exam";
import { NAME_MAX, NAME_MIN, write } from "@/lib/storage";
import { SEMESTERS, type Semester, type Student } from "@/lib/types";

type Props = { student?: Student; submitLabel: string; onSaved?: () => void };

export function StudentForm({ student, submitLabel, onSaved }: Props) {
  const id = useId();
  const [name, setName] = useState(student?.name ?? "");
  const [programmeId, setProgrammeId] = useState(student?.programmeId ?? "");
  const [semester, setSemester] = useState<Semester | "">(student?.semester ?? "");
  const [showErrors, setShowErrors] = useState(false);

  const cleanName = name.trim().replace(/\s+/g, " ");
  const errors = {
    name:
      cleanName.length < NAME_MIN || cleanName.length > NAME_MAX
        ? `Enter a name of ${NAME_MIN} to ${NAME_MAX} characters.`
        : "",
    programme: programmeId === "" ? "Choose your BS programme." : "",
    semester: semester === "" ? "Choose your semester." : "",
  };

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstError = errors.name ? "name" : errors.programme ? "programme" : errors.semester ? "semester" : null;
    if (firstError || semester === "") {
      setShowErrors(true);
      document.getElementById(`${id}-${firstError}`)?.focus();
      return;
    }
    setShowErrors(false);
    setName(cleanName);
    write("student", { name: cleanName, programmeId, semester });
    onSaved?.();
  }

  const errorText = (field: keyof typeof errors) =>
    showErrors && errors[field] ? (
      <p id={`${id}-${field}-error`} className="mt-1 text-sm font-medium text-bad">
        Error: {errors[field]}
      </p>
    ) : null;
  const errorProps = (field: keyof typeof errors) =>
    showErrors && errors[field]
      ? { "aria-invalid": true, "aria-describedby": `${id}-${field}-error` }
      : {};

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor={`${id}-name`} className="mb-1 block font-semibold">
          Name or nickname
        </label>
        <input
          id={`${id}-name`}
          className="field"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          required
          {...errorProps("name")}
        />
        {errorText("name")}
      </div>

      <div>
        <label htmlFor={`${id}-programme`} className="mb-1 block font-semibold">
          BS programme
        </label>
        <select
          id={`${id}-programme`}
          className="field"
          value={programmeId}
          onChange={(event) => setProgrammeId(event.target.value)}
          required
          {...errorProps("programme")}
        >
          <option value="" disabled>
            Choose your programme
          </option>
          {PROGRAMMES.map((programme) => (
            <option key={programme.id} value={programme.id}>
              {programme.name}
            </option>
          ))}
        </select>
        {errorText("programme")}
      </div>

      <fieldset {...errorProps("semester")}>
        <legend className="mb-1 font-semibold">Semester</legend>
        <div className="flex flex-wrap gap-2">
          {SEMESTERS.map((value, index) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-olive bg-white px-4 has-checked:bg-sage/40 has-checked:font-semibold"
            >
              <input
                id={index === 0 ? `${id}-semester` : undefined}
                type="radio"
                name={`${id}-semester`}
                value={value}
                checked={semester === value}
                onChange={() => setSemester(value)}
                className="size-4 accent-olive-dark"
              />
              {value}
            </label>
          ))}
        </div>
        {errorText("semester")}
      </fieldset>

      <button type="submit" className="btn btn-primary w-full sm:w-auto">
        {submitLabel}
      </button>
    </form>
  );
}
