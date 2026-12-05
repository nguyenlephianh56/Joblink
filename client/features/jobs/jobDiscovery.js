const fields = {
  'Ngành nghề': 'sector',
  'Địa điểm': 'location',
  'Hình thức': 'schedule',
  'Mức lương': 'salary',
  'Mức lương minh họa': 'salary',
  'Kinh nghiệm': 'experience',
  'Số lượng tuyển': 'vacancies',
  'Hạn nộp': 'deadline',
};

const sectionHeadings = {
  'công việc': 'description',
  'mô tả công việc': 'description',
  'yêu cầu': 'requirements',
  'yêu cầu ứng viên': 'requirements',
  'quyền lợi': 'benefits',
  'phúc lợi': 'benefits',
  'hồ sơ cần nộp kèm': 'documents',
  'hồ sơ ứng tuyển': 'documents',
};

export const initialJobSearch = { keyword: '', location: '', sector: '', payPeriod: '', schedule: '', experience: '', visible: 6 };

export function searchText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').trim().toLowerCase();
}

function readFact(line) {
  const separator = line.indexOf(':');
  if (separator < 0) return null;
  const label = line.slice(0, separator).trim();
  const value = line.slice(separator + 1).trim();
  return value && Object.hasOwn(fields, label) ? [fields[label], value] : null;
}

export function describeJob(job) {
  const description = job.description ?? '';
  const facts = Object.fromEntries(description.split('\n').map(readFact).filter(Boolean));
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

export function readJobSections(description) {
  const sections = { description: [], requirements: [], benefits: [], documents: [] };
  let section = 'description';
  let readingFacts = true;
  for (const line of (description ?? '').split('\n')) {
    const separator = line.indexOf(':');
    const label = (separator < 0 ? line : line.slice(0, separator)).trim().toLowerCase();
    if (Object.hasOwn(sectionHeadings, label)) {
      section = sectionHeadings[label];
      readingFacts = false;
      if (separator >= 0) sections[section].push(line.slice(separator + 1).trimStart());
    } else if (!readingFacts || !readFact(line)) {
      if (line.trim()) readingFacts = false;
      sections[section].push(line);
    }
  }
  return Object.fromEntries(Object.entries(sections).map(([key, lines]) => [key, lines.join('\n').trim()]));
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
