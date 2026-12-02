const fields = {
  'Ngành nghề': 'sector',
  'Địa điểm': 'location',
  'Hình thức': 'schedule',
  'Mức lương': 'salary',
  'Mức lương minh họa': 'salary',
  'Kinh nghiệm': 'experience',
};

export const initialJobSearch = { keyword: '', location: '', sector: '', payPeriod: '', schedule: '', experience: '', visible: 6 };

function searchText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').trim().toLowerCase();
}

function readFacts(description) {
  const facts = {};
  for (const line of description.split('\n')) {
    const separator = line.indexOf(':');
    const label = line.slice(0, separator).trim();
    if (separator < 0 || !Object.hasOwn(fields, label)) continue;
    const value = line.slice(separator + 1).trim();
    if (value) facts[fields[label]] = value;
  }
  return facts;
}

export function describeJob(job) {
  const description = job.description ?? '';
  const facts = readFacts(description);
  const salary = facts.salary ?? '';
  const payPeriod = salary.includes('/tháng') ? 'monthly' : salary.includes('/giờ') ? 'hourly' : '';
  return {
    job,
    ...facts,
    payPeriod,
    keywords: searchText(`${job.title} ${job.company} ${description}`),
    locationSearch: searchText(facts.location ?? description),
  };
}

export function getJobOptions(jobs, field, language) {
  const options = new Set(jobs.map((job) => job[field]).filter(Boolean));
  return [...options].sort((first, second) => first.localeCompare(second, language));
}

export function filterJobs(jobs, filters) {
  const keyword = searchText(filters.keyword);
  const location = searchText(filters.location);
  return jobs.filter((job) => (
    job.keywords.includes(keyword) && job.locationSearch.includes(location) &&
    (!filters.sector || job.sector === filters.sector) &&
    (!filters.payPeriod || job.payPeriod === filters.payPeriod) &&
    (!filters.schedule || job.schedule === filters.schedule) &&
    (!filters.experience || job.experience === filters.experience)
  ));
}
