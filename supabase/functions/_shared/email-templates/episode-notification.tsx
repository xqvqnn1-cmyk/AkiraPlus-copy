/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface EpisodeNotificationEmailProps {
  siteName: string
  siteUrl: string
  animeTitle: string
  episodeLabel: string
  airTime?: string
  posterUrl?: string
  animeSlug: string
  description?: string
}

export const EpisodeNotificationEmail = ({
  siteName,
  siteUrl,
  animeTitle,
  episodeLabel,
  airTime,
  posterUrl,
  animeSlug,
  description,
}: EpisodeNotificationEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>
      {animeTitle} — {episodeLabel} airs today on {siteName}!
    </Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>New Episode Today! 🎬</Heading>
        <Text style={text}>
          A new episode from your watchlist is airing today on{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          :
        </Text>

        {posterUrl && (
          <Img
            src={posterUrl}
            alt={animeTitle}
            width="120"
            height="170"
            style={{ borderRadius: '12px', marginBottom: '16px', objectFit: 'cover' as const }}
          />
        )}

        <Heading style={h2}>{animeTitle}</Heading>
        <Text style={episodeBadge}>{episodeLabel}</Text>
        {airTime && <Text style={timeText}>🕐 Airs at {airTime}</Text>}
        {description && <Text style={text}>{description}</Text>}

        <Button style={button} href={`${siteUrl}/anime/${animeSlug}`}>
          Watch Now
        </Button>

        <Text style={footer}>
          You're receiving this because this anime is in your watchlist. Remove it from your watchlist to stop these notifications.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default EpisodeNotificationEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'Outfit', 'Space Grotesk', Arial, sans-serif" }
const container = { padding: '32px 28px' }
const h1 = {
  fontSize: '24px',
  fontWeight: 'bold' as const,
  color: '#1a1a2e',
  margin: '0 0 20px',
}
const h2 = {
  fontSize: '18px',
  fontWeight: 'bold' as const,
  color: '#1a1a2e',
  margin: '0 0 6px',
}
const text = {
  fontSize: '14px',
  color: '#6b7280',
  lineHeight: '1.6',
  margin: '0 0 20px',
}
const episodeBadge = {
  fontSize: '13px',
  fontWeight: '600' as const,
  color: '#8b5cf6',
  margin: '0 0 8px',
}
const timeText = {
  fontSize: '13px',
  color: '#6b7280',
  margin: '0 0 20px',
}
const link = { color: '#8b5cf6', textDecoration: 'underline' }
const button = {
  backgroundColor: '#8b5cf6',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: '600' as const,
  borderRadius: '12px',
  padding: '14px 24px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#9ca3af', margin: '30px 0 0' }
