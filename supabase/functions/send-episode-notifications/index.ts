import * as React from 'npm:react@18.3.1'
import { renderAsync } from 'npm:@react-email/components@0.0.22'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { EpisodeNotificationEmail } from '../_shared/email-templates/episode-notification.tsx'

const SITE_NAME = "holo-flux-play"
const SITE_URL = "https://holo-flux-play.lovable.app"
const SENDER_DOMAIN = "notify.sevenstudio.digital"
const FROM_DOMAIN = "sevenstudio.digital"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD

  // 1. Get today's scheduled episodes with anime info
  const { data: schedule, error: schedError } = await supabase
    .from('anime_schedule')
    .select('*, anime_series:anime_id(id, title, slug, poster_url)')
    .eq('air_date', today)

  if (schedError) {
    console.error('Failed to fetch schedule', schedError)
    return new Response(JSON.stringify({ error: 'Failed to fetch schedule' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  if (!schedule?.length) {
    return new Response(JSON.stringify({ processed: 0, reason: 'no_episodes_today' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // 2. Get unique anime IDs from today's schedule
  const animeIds = [...new Set(schedule.map((s: any) => s.anime_id))]

  // 3. Find watchlist users for these anime (watchlist.anime_id is text, anime_series.id is uuid)
  const { data: watchlistEntries, error: wlError } = await supabase
    .from('watchlist')
    .select('user_id, anime_id')
    .in('anime_id', animeIds)

  if (wlError) {
    console.error('Failed to fetch watchlist', wlError)
    return new Response(JSON.stringify({ error: 'Failed to fetch watchlist' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  if (!watchlistEntries?.length) {
    return new Response(JSON.stringify({ processed: 0, reason: 'no_watchlist_matches' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // 4. Get user emails from auth (service role can access)
  const userIds = [...new Set(watchlistEntries.map((w: any) => w.user_id))]
  const { data: { users }, error: usersError } = await supabase.auth.admin.listUsers()

  if (usersError) {
    console.error('Failed to list users', usersError)
    return new Response(JSON.stringify({ error: 'Failed to list users' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const userEmailMap = new Map<string, string>()
  for (const u of users) {
    if (userIds.includes(u.id) && u.email) {
      userEmailMap.set(u.id, u.email)
    }
  }

  // 5. Build user → episodes map
  const userEpisodes = new Map<string, any[]>()
  for (const wl of watchlistEntries) {
    const eps = schedule.filter((s: any) => s.anime_id === wl.anime_id)
    if (eps.length && userEmailMap.has(wl.user_id)) {
      const existing = userEpisodes.get(wl.user_id) || []
      existing.push(...eps)
      userEpisodes.set(wl.user_id, existing)
    }
  }

  // 6. Render and enqueue one email per user per episode
  let enqueued = 0
  for (const [userId, episodes] of userEpisodes) {
    const email = userEmailMap.get(userId)
    if (!email) continue

    // Deduplicate episodes by ID
    const seen = new Set<string>()
    for (const ep of episodes) {
      if (seen.has(ep.id)) continue
      seen.add(ep.id)

      const anime = ep.anime_series
      const templateProps = {
        siteName: SITE_NAME,
        siteUrl: SITE_URL,
        animeTitle: anime?.title || ep.title,
        episodeLabel: ep.episode_label || ep.title,
        airTime: ep.air_time?.slice(0, 5),
        posterUrl: anime?.poster_url,
        animeSlug: anime?.slug || '',
        description: ep.description,
      }

      const html = await renderAsync(React.createElement(EpisodeNotificationEmail, templateProps))
      const text = await renderAsync(React.createElement(EpisodeNotificationEmail, templateProps), { plainText: true })

      const messageId = crypto.randomUUID()

      await supabase.from('email_send_log').insert({
        message_id: messageId,
        template_name: 'episode_notification',
        recipient_email: email,
        status: 'pending',
      })

      const { error: enqueueError } = await supabase.rpc('enqueue_email', {
        queue_name: 'transactional_emails',
        payload: {
          run_id: crypto.randomUUID(),
          message_id: messageId,
          to: email,
          from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
          sender_domain: SENDER_DOMAIN,
          subject: `🎬 ${anime?.title || ep.title} — ${ep.episode_label || 'New Episode'} airs today!`,
          html,
          text,
          purpose: 'transactional',
          label: 'episode_notification',
          queued_at: new Date().toISOString(),
        },
      })

      if (enqueueError) {
        console.error('Failed to enqueue notification', { userId, episodeId: ep.id, error: enqueueError })
      } else {
        enqueued++
      }
    }
  }

  console.log(`Episode notifications enqueued: ${enqueued}`)

  return new Response(
    JSON.stringify({ processed: enqueued }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
})
