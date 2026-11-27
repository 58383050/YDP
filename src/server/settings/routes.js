const SOURCE_PRIORITIES = '/api/settings/source-priorities';

export function createSettingsRoutes({ priority }) {
  return [
    {
      method: 'GET',
      path: SOURCE_PRIORITIES,
      handler: () => ({
        image: priority.orderFor('image'),
        name: priority.orderFor('name'),
        tag: priority.orderFor('tag'),
        available: priority.availableSources(),
        movable: priority.movableSources(),
      }),
    },
    {
      method: 'PUT',
      path: SOURCE_PRIORITIES,
      handler: ({ body }) => priority.reorderAll(body),
    },
  ];
}
