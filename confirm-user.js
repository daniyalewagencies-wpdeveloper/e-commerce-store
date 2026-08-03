const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split(/\r?\n/).forEach(line => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return;
  const parts = trimmed.split('=');
  if (parts.length >= 2) {
    const key = parts[0].trim();
    const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '').trim();
    env[key] = val;
  }
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseKey = env['SUPABASE_SERVICE_ROLE_KEY'];
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const emailToConfirm = 'daniyal.ewagencies@gmail.com';
  console.log(`Fetching users list to confirm email: ${emailToConfirm}...`);

  const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error('Error listing users:', listError.message);
    return;
  }

  console.log(`Found ${users.length} registered users.`);
  const targetUser = users.find(u => u.email === emailToConfirm);

  if (!targetUser) {
    console.error(`User with email ${emailToConfirm} not found in Supabase Auth!`);
    return;
  }

  console.log(`Found user: ${targetUser.id}. Confirming email...`);

  const { data: updatedUser, error: updateError } = await supabase.auth.admin.updateUserById(
    targetUser.id,
    { email_confirm: true }
  );

  if (updateError) {
    console.error('Error updating user:', updateError.message);
    return;
  }

  console.log('User email confirmed successfully!', updatedUser);

  // Grant the confirmed owner account access to the dashboard.
  const { data: profile, error: profError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', targetUser.id)
    .single();

  if (profError && profError.code !== 'PGRST116') {
    console.error('Could not read profile:', profError.message);
    return;
  }

  const profilePayload = {
    id: targetUser.id,
    email: targetUser.email,
    full_name: profile?.full_name || targetUser.user_metadata?.full_name || '',
    role: 'admin',
    updated_at: new Date().toISOString(),
  };
  const { error: roleError } = await supabase
    .from('profiles')
    .upsert(profilePayload, { onConflict: 'id' });

  if (roleError) {
    console.error('Could not grant admin access:', roleError.message);
    return;
  }

  console.log(`Admin access granted to ${targetUser.email}.`);
}

run();
