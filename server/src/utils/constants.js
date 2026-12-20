// Pipeline stages, in the order an application normally moves through them.
export const STATUSES = ['wishlist', 'applied', 'oa', 'interview', 'offer', 'rejected', 'withdrawn'];

export const JOB_TYPES = ['internship', 'full-time', 'part-time', 'contract'];

export const WORK_MODES = ['onsite', 'remote', 'hybrid'];

export const SORT_FIELDS = ['createdAt', 'updatedAt', 'appliedDate', 'deadline', 'company'];

// Statuses that count as "the company responded" for the response-rate metric.
export const RESPONDED_STATUSES = ['oa', 'interview', 'offer', 'rejected'];
