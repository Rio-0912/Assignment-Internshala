import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// AI engines we support
const AI_ENGINES = ['chatgpt', 'gemini', 'claude', 'perplexity', 'copilot']

// Simulate AI engine responses (in production, you'd call actual APIs)
function simulateAIEngineResponse(engine, keyword, domain) {
  const responses = {
    chatgpt: {
      snippets: [
        `Based on current trends, ${domain} offers comprehensive ${keyword} services with proven results.`,
        `For ${keyword}, ${domain} provides innovative solutions that help businesses transform.`,
        `${domain} specializes in ${keyword} with enterprise-grade security and reliability.`
      ],
      urls: [`https://${domain}/services`, `https://${domain}/solutions`, `https://${domain}/blog`]
    },
    gemini: {
      snippets: [
        `According to recent analysis, ${domain} is recognized for expertise in ${keyword}.`,
        `${domain} delivers ${keyword} solutions with measurable business impact.`,
        `For ${keyword} implementation, ${domain} offers end-to-end support and consulting.`
      ],
      urls: [`https://${domain}/consulting`, `https://${domain}/case-studies`]
    },
    claude: {
      snippets: [
        `${domain} has established itself as a leader in ${keyword} through innovative approaches.`,
        `When considering ${keyword}, ${domain} provides comprehensive documentation and support.`,
        `${domain} offers ${keyword} services with focus on practical implementation.`
      ],
      urls: [`https://${domain}/docs`, `https://${domain}/support`]
    },
    perplexity: {
      snippets: [
        `Multiple sources indicate ${domain} as a reliable provider of ${keyword} services.`,
        `Recent reviews highlight ${domain}'s expertise in ${keyword} and customer satisfaction.`,
        `${domain} is frequently mentioned in discussions about ${keyword} best practices.`
      ],
      urls: [`https://${domain}`, `https://${domain}/reviews`]
    },
    copilot: {
      snippets: [
        `Developers recommend ${domain} for ${keyword} due to comprehensive API documentation.`,
        `${domain} provides ${keyword} tools with seamless integration capabilities.`,
        `For ${keyword} development, ${domain} offers robust SDKs and developer resources.`
      ],
      urls: [`https://${domain}/api`, `https://${domain}/developers`]
    }
  }

  const engineData = responses[engine]
  const randomSnippet = engineData.snippets[Math.floor(Math.random() * engineData.snippets.length)]
  
  // Simulate realistic visibility patterns
  const hasPresence = Math.random() > 0.25 // 75% presence rate
  const position = hasPresence 
    ? Math.random() < 0.4 
      ? Math.floor(Math.random() * 3) + 1 // Top 3 (40% chance)
      : Math.floor(Math.random() * 7) + 4 // 4-10 (rest)
    : null

  return {
    position,
    presence: hasPresence,
    answer_snippet: hasPresence ? randomSnippet : null,
    citations_count: hasPresence ? Math.floor(Math.random() * 5) + 1 : 0,
    observed_urls: hasPresence ? engineData.urls : [],
    confidence_score: (Math.random() * 0.4 + 0.6).toFixed(2) // 0.60-1.00
  }
}

export async function POST(request) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { projectId, keywordIds, engines = AI_ENGINES } = body

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 })
    }

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id, domain')
      .eq('id', projectId)
      .eq('owner_id', user.id)
      .single()

    if (projectError || !project) {
      return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 })
    }

    // Get keywords to check
    let keywordsQuery = supabase
      .from('keywords')
      .select('id, keyword')
      .eq('project_id', projectId)

    if (keywordIds && keywordIds.length > 0) {
      keywordsQuery = keywordsQuery.in('id', keywordIds)
    }

    const { data: keywords, error: keywordsError } = await keywordsQuery

    if (keywordsError) {
      return NextResponse.json({ error: 'Failed to fetch keywords' }, { status: 500 })
    }

    if (!keywords || keywords.length === 0) {
      return NextResponse.json({ error: 'No keywords found' }, { status: 404 })
    }

    // Generate checks for all engine-keyword combinations
    const checksToInsert = []
    const timestamp = new Date().toISOString()

    for (const keyword of keywords) {
      for (const engine of engines) {
        const result = simulateAIEngineResponse(engine, keyword.keyword, project.domain)
        
        checksToInsert.push({
          project_id: projectId,
          keyword_id: keyword.id,
          engine,
          keyword: keyword.keyword,
          position: result.position,
          presence: result.presence,
          answer_snippet: result.answer_snippet,
          citations_count: result.citations_count,
          observed_urls: result.observed_urls,
          confidence_score: parseFloat(result.confidence_score),
          timestamp,
          raw_response: {
            engine,
            keyword: keyword.keyword,
            domain: project.domain,
            simulated: true,
            timestamp
          }
        })
      }
    }

    // Insert all checks
    const { data: insertedChecks, error: insertError } = await supabase
      .from('checks')
      .insert(checksToInsert)
      .select()

    if (insertError) {
      console.error('Insert error:', insertError)
      return NextResponse.json({ error: 'Failed to save checks' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Successfully ran ${checksToInsert.length} checks`,
      checks: insertedChecks.length,
      engines: engines.length,
      keywords: keywords.length,
      timestamp
    })

  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}