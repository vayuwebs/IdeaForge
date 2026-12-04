-- Users / owners
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT,
  business_name TEXT,
  business_context TEXT,     -- AI uses this for context
  email_style_sample TEXT,   -- AI learns writing style from this
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Idea evaluations
CREATE TABLE ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  title TEXT,
  input_text TEXT NOT NULL,
  result_json JSONB NOT NULL,
  overall_score INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Connected email accounts
CREATE TABLE email_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  email_address TEXT NOT NULL,
  display_name TEXT,
  provider TEXT DEFAULT 'gmail',
  access_token TEXT,
  refresh_token TEXT,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Staff members
CREATE TABLE staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT,
  department TEXT,
  phone TEXT,
  avatar_color TEXT,
  performance_score INTEGER DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Teams
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  name TEXT NOT NULL,
  department TEXT,
  manager_staff_id UUID NOT NULL REFERENCES staff(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Team memberships
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  is_manager BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(team_id, staff_id)
);

-- Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES staff(id),
  assigned_team_id UUID REFERENCES teams(id),
  assignment_type TEXT DEFAULT 'unassigned',
  due_date TIMESTAMPTZ,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'todo',
  is_recurring BOOLEAN DEFAULT false,
  recurrence_pattern TEXT,
  ai_risk_flag BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Expenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  category TEXT,
  description TEXT,
  amount DECIMAL(12,2),
  currency TEXT DEFAULT 'INR',
  expense_date DATE,
  added_by UUID REFERENCES staff(id),
  receipt_url TEXT,
  status TEXT DEFAULT 'approved',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Notes
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  title TEXT,
  content TEXT,
  category TEXT DEFAULT 'manual',
  source TEXT,
  source_ref TEXT,
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- AI command/action log
CREATE TABLE ai_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  command_text TEXT,
  action_type TEXT,
  action_detail JSONB,
  status TEXT DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Owner voice samples
CREATE TABLE voice_samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  email_subject TEXT,
  email_body TEXT,
  recipient_type TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_samples ENABLE ROW LEVEL SECURITY;

-- Create policies so users can only access their own data
CREATE POLICY "Users can manage their own profiles"
ON profiles FOR ALL USING (auth.uid() = id);

CREATE POLICY "Users can manage their own ideas"
ON ideas FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own email accounts"
ON email_accounts FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own staff"
ON staff FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own teams"
ON teams FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own team memberships"
ON team_members FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own tasks"
ON tasks FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own expenses"
ON expenses FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own notes"
ON notes FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own ai_actions"
ON ai_actions FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own voice_samples"
ON voice_samples FOR ALL USING (auth.uid() = user_id);
