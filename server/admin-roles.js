const permissions=['dashboard.view','products.view','products.create','products.update','categories.manage','inventory.view','inventory.adjust','orders.view','orders.update_status','customers.view','customers.manage','reviews.view','reviews.manage','marketing.manage','content.manage','tryon.view','tryon.configure','tryon.retry','tryon.delete','reports.view','payments.manage','admins.manage','audit.view','settings.view','settings.manage'];
const grants={owner:permissions,manager:permissions.filter(x=>!['admins.manage','audit.view'].includes(x)),product_manager:['dashboard.view','products.view','products.create','products.update','categories.manage','inventory.view','inventory.adjust','reviews.view','reviews.manage'],order_manager:['dashboard.view','orders.view','orders.update_status','customers.view','customers.manage','inventory.view','reports.view'],content_manager:['dashboard.view','products.view','marketing.manage','content.manage'],support:['dashboard.view','orders.view','customers.view'],finance_manager:['dashboard.view','orders.view','reports.view','payments.manage'],ai_operations:['dashboard.view','tryon.view','tryon.configure','tryon.retry','tryon.delete','settings.view'],analyst:['dashboard.view','reports.view']};

export async function syncAdminRoles(c){
  for(const role of Object.keys(grants))await c.execute('INSERT INTO admin_roles(name,description) VALUES(?,?) ON DUPLICATE KEY UPDATE description=VALUES(description)',[role,role.replaceAll('_',' ')]);
  for(const key of permissions)await c.execute('INSERT IGNORE INTO admin_permissions(permission_key) VALUES(?)',[key]);
  for(const [role,keys] of Object.entries(grants)){
    const [[r]]=await c.execute('SELECT id FROM admin_roles WHERE name=?',[role]);
    for(const key of keys){const [[p]]=await c.execute('SELECT id FROM admin_permissions WHERE permission_key=?',[key]);await c.execute('INSERT IGNORE INTO admin_role_permissions(role_id,permission_id) VALUES(?,?)',[r.id,p.id])}
  }
  const [admins]=await c.query('SELECT id,role FROM admin_users');
  for(const a of admins){const role=grants[a.role]?a.role:'manager',[[r]]=await c.execute('SELECT id FROM admin_roles WHERE name=?',[role]);await c.execute('DELETE FROM admin_user_roles WHERE admin_user_id=?',[a.id]);await c.execute('INSERT IGNORE INTO admin_user_roles(admin_user_id,role_id) VALUES(?,?)',[a.id,r.id])}
}
