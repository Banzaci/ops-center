export class ProjectHasServicesError extends Error {
  // Keep database-specific errors out of the business layer.
  constructor() {
    super('Project has registered services');
    this.name = 'ProjectHasServicesError';
  }
}