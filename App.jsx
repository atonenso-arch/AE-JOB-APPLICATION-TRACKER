import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "job-application-tracker-v2";

const STATUS_OPTIONS = ["Applied", "Interview", "Assessment", "Offer", "Rejected", "Saved"];

const EMPTY_FORM = {
  company: "",
  role: "",
  location: "",
  status: "Applied",
  dateApplied: "",
  deadline: "",
  salary: "",
  link: "",
  contact: "",
  notes: "",
};

function createId() {
  if (typeof window !== "undefined" && window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `job-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const STARTER_APPLICATIONS = [
  {
    id: "starter-1",
    company: "Sample Company",
    role: "Social Media Manager",
    location: "Remote",
    status: "Applied",
    dateApplied: new Date().toISOString().slice(0, 10),
    deadline: "",
    salary: "$500/month",
    link: "",
    contact: "",
    notes: "Follow up after 5 days.",
  },
  {
    id: "starter-2",
    company: "Creative Agency",
    role: "Marketing Assistant",
    location: "EST Hours",
    status: "Interview",
    dateApplied: "",
    deadline: "",
    salary: "$3/hr",
    link: "",
    contact: "Debbie",
    notes: "Prepare portfolio and short intro script.",
  },
];

function getStats(applications) {
  return STATUS_OPTIONS.reduce(
    (acc, status) => {
      acc[status] = applications.filter((app) => app.status === status).length;
      return acc;
    },
    { Total: applications.length }
  );
}

function normalizeText(value) {
  return String(value || "").toLowerCase().trim();
}

function filterAndSortApplications(applications, query, statusFilter, sortBy) {
  const lowerQuery = normalizeText(query);

  return [...applications]
    .filter((app) => {
      const searchableText = [
        app.company,
        app.role,
        app.location,
        app.status,
        app.salary,
        app.contact,
        app.notes,
      ]
        .map(normalizeText)
        .join(" ");

      const matchesSearch = searchableText.includes(lowerQuery);
      const matchesStatus = statusFilter === "All" || app.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === "company") return String(a.company || "").localeCompare(String(b.company || ""));
      if (sortBy === "status") return String(a.status || "").localeCompare(String(b.status || ""));
      if (sortBy === "deadline") return String(a.deadline || "9999-12-31").localeCompare(String(b.deadline || "9999-12-31"));
      return String(b.dateApplied || "").localeCompare(String(a.dateApplied || ""));
    });
}

function sanitizeImportedApplication(item) {
  return {
    ...EMPTY_FORM,
    ...item,
    id: item && item.id ? String(item.id) : createId(),
    status: STATUS_OPTIONS.includes(item && item.status) ? item.status : "Applied",
  };
}

function runDeveloperTests() {
  const testApps = [
    { id: "1", company: "Beta", role: "Designer", status: "Applied", dateApplied: "2026-04-01", deadline: "2026-05-10" },
    { id: "2", company: "Alpha", role: "SMM", status: "Interview", dateApplied: "2026-04-03", deadline: "2026-05-01" },
    { id: "3", company: "Gamma", role: "VA", status: "Rejected", dateApplied: "2026-03-30", deadline: "" },
  ];

  const stats = getStats(testApps);
  console.assert(stats.Total === 3, "Expected total applications to be 3");
  console.assert(stats.Applied === 1, "Expected Applied count to be 1");
  console.assert(stats.Interview === 1, "Expected Interview count to be 1");

  const searchResult = filterAndSortApplications(testApps, "smm", "All", "newest");
  console.assert(searchResult.length === 1 && searchResult[0].company === "Alpha", "Expected search to find Alpha SMM");

  const statusResult = filterAndSortApplications(testApps, "", "Rejected", "newest");
  console.assert(statusResult.length === 1 && statusResult[0].company === "Gamma", "Expected status filter to find Gamma");

  const deadlineResult = filterAndSortApplications(testApps, "", "All", "deadline");
  console.assert(deadlineResult[0].company === "Alpha", "Expected nearest deadline first");

  const companyResult = filterAndSortApplications(testApps, "", "All", "company");
  console.assert(companyResult[0].company === "Alpha", "Expected company sort A-Z");

  const sanitized = sanitizeImportedApplication({ company: "No Status", role: "Tester", status: "Unknown" });
  console.assert(sanitized.status === "Applied", "Expected invalid imported status to default to Applied");

  const originalOrder = testApps.map((app) => app.company).join(",");
  filterAndSortApplications(testApps, "", "All", "company");
  console.assert(testApps.map((app) => app.company).join(",") === originalOrder, "Expected sorting to avoid mutating original array");
}

if (typeof window !== "undefined") {
  runDeveloperTests();
}

export default function App() {
  const [applications, setApplications] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed.map(sanitizeImportedApplication) : STARTER_APPLICATIONS;
    } catch {
      return STARTER_APPLICATIONS;
    }
  });

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch {
      setMessage("Your browser blocked local saving, but the tracker still works during this session.");
    }
  }, [applications]);

  const stats = useMemo(() => getStats(applications), [applications]);

  const filteredApplications = useMemo(
    () => filterAndSortApplications(applications, query, statusFilter, sortBy),
    [applications, query, statusFilter, sortBy]
  );

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!form.company.trim() || !form.role.trim()) {
      setMessage("Please add both company and role before saving.");
      return;
    }

    if (editingId) {
      setApplications((current) =>
        current.map((app) => (app.id === editingId ? { ...form, id: editingId } : app))
      );
      setMessage("Application updated.");
    } else {
      setApplications((current) => [{ ...form, id: createId() }, ...current]);
      setMessage("Application added.");
    }

    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEdit(application) {
    setForm({ ...EMPTY_FORM, ...application });
    setEditingId(application.id);
    setMessage("Editing selected application.");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMessage("Edit cancelled.");
  }

  function deleteApplication(id) {
    setApplications((current) => current.filter((app) => app.id !== id));
    if (editingId === id) cancelEdit();
    setMessage("Application deleted.");
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(applications, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "job-application-tracker.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setMessage("Backup exported.");
  }

  function importData(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data)) throw new Error("Expected an array of applications.");
        setApplications(data.map(sanitizeImportedApplication));
        setMessage("Backup imported.");
      } catch {
        setMessage("Invalid tracker file. Please import a valid JSON backup.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-8 text-white shadow-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white/80 ring-1 ring-white/15">
                <span aria-hidden="true">💼</span>
                Personal job hunt dashboard
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Job Application Tracker</h1>
              <p className="mt-3 max-w-2xl text-base text-slate-300">
                Track every application, interview, deadline, contact, salary offer, and follow-up note in one clean dashboard.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={exportData}
                className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
              >
                ⬇ Export
              </button>
              <label className="inline-flex cursor-pointer items-center rounded-2xl bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15">
                ⬆ Import
                <input type="file" accept="application/json" className="hidden" onChange={importData} />
              </label>
            </div>
          </div>
        </header>

        {message && (
          <div className="mb-6 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200">
            {message}
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
          {["Total", ...STATUS_OPTIONS].map((label) => (
            <div key={label} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-3xl font-bold">{stats[label] || 0}</p>
            </div>
          ))}
        </section>

        <main className="grid gap-8 lg:grid-cols-[420px_1fr]">
          <section className="h-fit rounded-[2rem] bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{editingId ? "Edit application" : "Add application"}</h2>
                <p className="mt-1 text-sm text-slate-500">Company and role are required.</p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                  aria-label="Cancel edit"
                >
                  ✕
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Company" name="company" value={form.company} onChange={handleChange} placeholder="Company name" required />
                <Field label="Role" name="role" value={form.role} onChange={handleChange} placeholder="Job title" required />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Location" name="location" value={form.location} onChange={handleChange} placeholder="Remote, EST, Manila" />
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Date applied" name="dateApplied" type="date" value={form.dateApplied} onChange={handleChange} />
                <Field label="Deadline" name="deadline" type="date" value={form.deadline} onChange={handleChange} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Salary / Rate" name="salary" value={form.salary} onChange={handleChange} placeholder="$3/hr, $500/month" />
                <Field label="Contact" name="contact" value={form.contact} onChange={handleChange} placeholder="Name or email" />
              </div>

              <Field label="Job link" name="link" value={form.link} onChange={handleChange} placeholder="https://..." />

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Follow-up reminder, interview notes, requirements..."
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-slate-950 px-4 py-4 text-base font-semibold text-white transition hover:bg-slate-800"
              >
                {editingId ? "💾 Save changes" : "+ Add application"}
              </button>
            </form>
          </section>

          <section>
            <div className="mb-5 grid gap-4 rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:grid-cols-[1fr_180px_180px]">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search company, role, notes..."
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
              />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
              >
                <option value="All">All statuses</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
              >
                <option value="newest">Newest applied</option>
                <option value="deadline">Nearest deadline</option>
                <option value="company">Company A-Z</option>
                <option value="status">Status A-Z</option>
              </select>
            </div>

            <div className="space-y-4">
              {filteredApplications.map((application) => (
                <article key={application.id} className="rounded-[2rem] bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
                  <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <StatusBadge status={application.status} />
                        {application.deadline && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                            📅 Deadline: {application.deadline}
                          </span>
                        )}
                      </div>

                      <h3 className="text-2xl font-bold tracking-tight text-slate-950">{application.role}</h3>
                      <p className="mt-1 text-slate-600">
                        🏢 {application.company}{application.location ? ` • ${application.location}` : ""}
                      </p>

                      <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                        {application.dateApplied && <Info label="Applied" value={application.dateApplied} />}
                        {application.salary && <Info label="Salary / Rate" value={application.salary} />}
                        {application.contact && <Info label="Contact" value={application.contact} />}
                        {application.link && (
                          <a href={application.link} target="_blank" rel="noreferrer" className="font-medium text-slate-950 hover:underline">
                            🔗 Open job link
                          </a>
                        )}
                      </div>

                      {application.notes && (
                        <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-100">
                          <div className="mb-1 font-semibold text-slate-950">📝 Notes</div>
                          {application.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 xl:flex-col">
                      <button
                        type="button"
                        onClick={() => startEdit(application)}
                        className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold transition hover:bg-slate-50"
                      >
                        ✎ Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteApplication(application.id)}
                        className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}

              {filteredApplications.length === 0 && (
                <div className="rounded-[2rem] bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-200">
                  <div className="text-5xl" aria-hidden="true">✅</div>
                  <h3 className="mt-4 text-xl font-bold">No applications found</h3>
                  <p className="mt-2 text-sm text-slate-500">Try changing your search or filter, or add your first job application using the form.</p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, placeholder, type = "text", required = false }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">{label}</label>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
      />
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="font-medium text-slate-800">{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const classes = {
    Applied: "bg-blue-50 text-blue-700 ring-blue-100",
    Interview: "bg-purple-50 text-purple-700 ring-purple-100",
    Assessment: "bg-amber-50 text-amber-700 ring-amber-100",
    Offer: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    Rejected: "bg-rose-50 text-rose-700 ring-rose-100",
    Saved: "bg-slate-50 text-slate-700 ring-slate-100",
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ${classes[status] || classes.Applied}`}>
      {status || "Applied"}
    </span>
  );
}
