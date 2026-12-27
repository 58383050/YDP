import { withTransaction } from '../db.js';
import { createPreferencePackage } from './preference-package.js';

const SOURCE_PRIORITIES = '/api/settings/source-priorities';
const PREFERENCE_PACKAGE = '/api/settings/preference-package';

export function createSettingsRoutes({ priority, db, prefs }) {
  const preferencePackage = createPreferencePackage({ db, prefs, priority });
  const currentOrders = () => ({
    image: priority.orderFor('image'),
    name: priority.orderFor('name'),
    tag: priority.orderFor('tag'),
  });
  // 请求体只带用户改过的组；缺的组在同一事务内取当前已存排序。非对象请求体原样交校验拒绝。
  const saveOrders = (body) => withTransaction(db, () => priority.reorderAll(
    body !== null && typeof body === 'object' && !Array.isArray(body) ? { image: priority.orderFor('image'), name: priority.orderFor('name'), ...body } : body,
  ));
  return [
    {
      method: 'GET',
      path: SOURCE_PRIORITIES,
      handler: () => ({
        ...currentOrders(),
        available: priority.availableSources(),
        movable: priority.movableSources(),
      }),
    },
    {
      method: 'PUT',
      path: SOURCE_PRIORITIES,
      handler: ({ body }) => saveOrders(body),
    },
    {
      method: 'POST',
      path: SOURCE_PRIORITIES,
      handler: ({ body }) => saveOrders(body),
    },
    // seq 84：偏好设置包的导出、只读预览与明确应用。
    {
      method: 'GET',
      path: PREFERENCE_PACKAGE,
      handler: () => preferencePackage.exportPreferences(),
    },
    {
      method: 'POST',
      path: `${PREFERENCE_PACKAGE}/preview`,
      handler: ({ body }) => preferencePackage.previewImport(body),
    },
    {
      method: 'POST',
      path: `${PREFERENCE_PACKAGE}/apply`,
      handler: ({ body }) => preferencePackage.applyImport(body?.package, { overwrite: body?.overwrite }),
    },
  ];
}
