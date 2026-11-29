import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ListScreenSkeleton } from '@/components/screen-skeletons';
import { FadeIn, MotionPressable } from '@/components/wayfinder/motion';
import { Button, Card, EmptyState, Field, PageHeader, SectionTitle, StatusPill } from '@/components/wayfinder/ui';
import { FontFamily, LoaderAccent, Type } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useTabBarSpace, useWayfinder } from '@/hooks/use-wayfinder';
import { createSupportTicket, fetchSupportTickets } from '@/lib/mobility-api';
import { toast } from '@/lib/toast';
import type { TicketRow } from '@/types/entities';

const ISSUE_SHORTCUTS = [
  { label: 'Vehicle', subject: 'Vehicle issue', icon: 'bicycle-outline' },
  { label: 'Payment', subject: 'Payment issue', icon: 'card-outline' },
  { label: 'Station', subject: 'Station issue', icon: 'location-outline' },
] as const;

function formatDay(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function statusLabel(status: string | null): string {
  const s = (status ?? '').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : '—';
}

export default function SupportScreen() {
  const { c } = useWayfinder();
  const tabBarSpace = useTabBarSpace();
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);
  const screenFocusRef = useRef(false);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const { data, error } = await fetchSupportTickets(user.id);
        if (!error && data) setTickets(data);
        else setTickets([]);
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      const silent = screenFocusRef.current;
      screenFocusRef.current = true;
      void load({ silent });
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  function clearForm() {
    setSubject('');
    setDescription('');
  }

  async function submitTicket() {
    if (!user) return;
    if (!subject.trim() || !description.trim()) {
      toast.error('Missing info', { message: 'Add a subject and a description.' });
      return;
    }
    setSending(true);
    const { error } = await createSupportTicket(user.id, subject.trim(), description.trim());
    setSending(false);
    if (error) {
      toast.error('Could not send ticket', { message: error.message });
      return;
    }
    clearForm();
    toast.success('Ticket sent', { message: 'Our team will reply here.' });
    void load({ silent: true });
  }

  if (loading && !refreshing) {
    return <ListScreenSkeleton pageBg={c.bg} withHeading={false} />;
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={LoaderAccent} colors={[LoaderAccent]} />
        }>
        <View style={styles.pageHeader}>
          <PageHeader title="We’re here to help." subtitle="Get help with a ride, payment, or station." />
        </View>

        <FadeIn>
        <Card style={styles.form}>
          <SectionTitle title="How can we help?" />
          <View style={styles.shortcuts}>
            {ISSUE_SHORTCUTS.map((issue) => {
              const selected = subject === issue.subject;
              return (
                <MotionPressable key={issue.label} accessibilityRole="button"
                  accessibilityLabel={`Get help with a ${issue.label.toLowerCase()}`}
                  accessibilityState={{ selected }} disabled={sending} onPress={() => setSubject(issue.subject)}
                  style={[styles.shortcut, { backgroundColor: selected ? c.accentSoft : c.bg, borderColor: selected ? c.accentText : c.line }]}>
                  <Ionicons name={issue.icon} size={23} color={selected ? c.accentText : c.text} />
                  <Text style={[styles.shortcutText, { color: selected ? c.accentText : c.text }]}>{issue.label}</Text>
                </MotionPressable>
              );
            })}
          </View>
          <Field label="Subject" placeholder="What do you need help with?" editable={!sending} value={subject} onChangeText={setSubject} style={styles.field} />
          <Field
            label="Tell us a little more"
            placeholder="What happened? Add a vehicle or station name if you can."
            editable={!sending}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            style={styles.field}
          />
          <View style={styles.actions}>
            <Button label="Clear" variant="text" onPress={clearForm} disabled={sending || (!subject && !description)} height={50} radius={16} style={styles.flex} />
            <Button label="Send message" onPress={() => void submitTicket()} loading={sending} disabled={!subject.trim() || !description.trim()}
              height={50} radius={16} style={styles.submit} />
          </View>
        </Card>
        </FadeIn>

        <SectionTitle title="Your tickets" style={styles.section} />
        {tickets.length === 0 ? (
          <EmptyState icon="chatbubbles-outline" title="All clear for now"
            description="When you send a message, you can follow its status here." />
        ) : (
          <Card style={styles.list}>
            {tickets.map((item, i) => {
              const status = (item.status ?? '').toLowerCase();
              const done = status === 'resolved' || status === 'closed';
              const color = done ? c.success : status ? c.warning : c.muted;
              return (
                <View key={item.ticket_id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: c.line }]}>
                  <View style={done ? [styles.dot, { backgroundColor: color }] : [styles.dot, styles.ring, { borderColor: color }]} />
                  <View style={styles.rowText}>
                    <Text style={[Type.body, { color: c.text }]} numberOfLines={1}>
                      {item.subject ?? 'Ticket'}
                    </Text>
                    {item.description ? (
                      <Text style={[Type.secondary, { color: c.muted }]} numberOfLines={2}>
                        {item.description}
                      </Text>
                    ) : null}
                    <Text style={[Type.secondary, { color: c.muted }]} numberOfLines={1}>
                      #{item.ticket_id.slice(0, 6).toUpperCase()}
                      {formatDay(item.created_at) ? ` · ${formatDay(item.created_at)}` : ''}
                    </Text>
                  </View>
                  <StatusPill label={statusLabel(item.status)} color={color} />
                </View>
              );
            })}
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  pageHeader: { marginHorizontal: -20 },
  form: { borderRadius: 26, padding: 20 },
  shortcuts: { flexDirection: 'row', gap: 8, marginTop: 18, marginBottom: 4 },
  shortcut: { flex: 1, minHeight: 80, borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 8 },
  shortcutText: { fontFamily: FontFamily.semibold, fontSize: 14 },
  field: { marginTop: 14 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  submit: { flex: 2 },
  section: { marginTop: 22, marginBottom: 12, marginHorizontal: 8 },
  list: { paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  ring: { borderWidth: 3 },
  rowText: { flex: 1, minWidth: 0 },
});
