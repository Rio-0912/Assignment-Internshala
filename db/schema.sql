CREATE TYPE ai_engine AS ENUM ('chatgpt', 'gemini', 'claude', 'perplexity', 'copilot');

CREATE TABLE projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    domain TEXT NOT NULL,
    competitors TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own projects" ON projects
    FOR ALL USING (auth.uid() = owner_id);

CREATE TABLE keywords (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    keyword TEXT NOT NULL,
    target_position INTEGER DEFAULT 1,
    priority INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id, keyword)
);

ALTER TABLE keywords ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view keywords for their projects" ON keywords
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM projects 
            WHERE projects.id = keywords.project_id 
            AND projects.owner_id = auth.uid()
        )
    );

CREATE TABLE checks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    keyword_id UUID REFERENCES keywords(id) ON DELETE CASCADE NOT NULL,
    engine ai_engine NOT NULL,
    keyword TEXT NOT NULL,
    position INTEGER,
    presence BOOLEAN DEFAULT FALSE,
    answer_snippet TEXT,
    citations_count INTEGER DEFAULT 0,
    observed_urls TEXT[],
    confidence_score DECIMAL(3,2),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    raw_response JSONB
);

ALTER TABLE checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view checks for their projects" ON checks
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM projects 
            WHERE projects.id = checks.project_id 
            AND projects.owner_id = auth.uid()
        )
    );

CREATE INDEX idx_projects_owner_id ON projects(owner_id);
CREATE INDEX idx_keywords_project_id ON keywords(project_id);
CREATE INDEX idx_checks_project_id ON checks(project_id);
CREATE INDEX idx_checks_keyword_id ON checks(keyword_id);
CREATE INDEX idx_checks_timestamp ON checks(timestamp);
CREATE INDEX idx_checks_engine ON checks(engine);
CREATE INDEX idx_checks_presence ON checks(presence);
CREATE INDEX idx_checks_position ON checks(position);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON projects
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
