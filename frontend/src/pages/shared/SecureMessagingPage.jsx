import { useEffect, useMemo, useRef, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { messagingApi, ordonnanceApi, receptionistApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import useDataSync from '../../hooks/useDataSync';

const roleBadgeClass = {
  patient: 'bg-cyan-100 text-cyan-800',
  receptionniste: 'bg-indigo-100 text-indigo-800',
  infirmiere: 'bg-emerald-100 text-emerald-800',
  infirmier: 'bg-emerald-100 text-emerald-800',
  pharmacien: 'bg-amber-100 text-amber-800',
};

const roleLabel = {
  patient: 'Patient',
  receptionniste: 'Receptionniste',
  infirmiere: 'Infirmier(e)',
  infirmier: 'Infirmier',
  pharmacien: 'Pharmacien',
};

const roleLayoutByUserRole = {
  receptionniste: 'reception',
  infirmiere: 'infirmiere',
  infirmier: 'infirmiere',
  pharmacien: 'pharmacien',
  patient: 'patient',
};

const contextTypeLabels = {
  ordonnance: 'Ordonnance',
  care_note: 'Note de soin',
  appointment_details: 'Details rendez-vous',
};

const getListPayload = (response) => {
  const payload = response?.data;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  return [];
};

const toNumericId = (value) => {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
};

const areContactsEquivalent = (left = [], right = []) => {
  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    if (
      toNumericId(left[index]?.id) !== toNumericId(right[index]?.id)
      || String(left[index]?.name || '') !== String(right[index]?.name || '')
      || String(left[index]?.role || '') !== String(right[index]?.role || '')
    ) {
      return false;
    }
  }

  return true;
};

const areConversationsEquivalent = (left = [], right = []) => {
  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    if (
      toNumericId(left[index]?.id) !== toNumericId(right[index]?.id)
      || toNumericId(left[index]?.other_user?.id) !== toNumericId(right[index]?.other_user?.id)
      || Number(left[index]?.unread_count || 0) !== Number(right[index]?.unread_count || 0)
      || String(left[index]?.last_message_at || '') !== String(right[index]?.last_message_at || '')
      || toNumericId(left[index]?.last_message?.id) !== toNumericId(right[index]?.last_message?.id)
      || String(left[index]?.last_message?.status || '') !== String(right[index]?.last_message?.status || '')
    ) {
      return false;
    }
  }

  return true;
};

const SecureMessagingPage = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [draftContact, setDraftContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageContent, setMessageContent] = useState('');
  const [contextType, setContextType] = useState('');
  const [ordonnanceId, setOrdonnanceId] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [careNote, setCareNote] = useState('');
  const [ordonnanceOptions, setOrdonnanceOptions] = useState([]);
  const [appointmentOptions, setAppointmentOptions] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const endRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const lastConversationRef = useRef(null);
  const lastMessageIdRef = useRef(null);
  const messageRequestSeqRef = useRef(0);

  const senderRole = String(user?.role || '');
  const layoutRole = roleLayoutByUserRole[senderRole] || 'reception';

  const senderContextTypes = useMemo(() => {
    if (senderRole === 'pharmacien') {
      return ['ordonnance'];
    }

    if (senderRole === 'receptionniste') {
      return ['appointment_details'];
    }

    if (senderRole === 'infirmiere' || senderRole === 'infirmier') {
      return ['care_note'];
    }

    return [];
  }, [senderRole]);

  const selectedConversation = useMemo(() => {
    const selectedId = toNumericId(selectedConversationId);

    return conversations.find((conversation) => toNumericId(conversation?.id) === selectedId) || null;
  }, [conversations, selectedConversationId]);

  const activeContact = selectedConversation?.other_user || draftContact;

  const loadConversations = async (options = {}) => {
    const { silent = false } = options;

    if (!user?.id) {
      return;
    }

    try {
      if (!silent) {
        setLoadingConversations(true);
      }

      const response = await messagingApi.listConversations();
      const conversationItems = Array.isArray(response?.data?.data) ? response.data.data : [];
      const contactsList = Array.isArray(response?.data?.contacts) ? response.data.contacts : [];
      const unread = Number(response?.data?.meta?.unread_total || 0);

      setConversations((previous) => (areConversationsEquivalent(previous, conversationItems) ? previous : conversationItems));
      setContacts((previous) => (areContactsEquivalent(previous, contactsList) ? previous : contactsList));
      setUnreadTotal(unread);

      const selectedId = toNumericId(selectedConversationId);

      if (!selectedId && !draftContact && conversationItems.length > 0) {
        setSelectedConversationId(toNumericId(conversationItems[0]?.id));
      }

      if (selectedId && !conversationItems.some((item) => toNumericId(item?.id) === selectedId)) {
        setSelectedConversationId(toNumericId(conversationItems[0]?.id));
      }
    } catch (requestError) {
      if (!silent) {
        setError(requestError?.response?.data?.message || 'Impossible de charger les conversations.');
      }
    } finally {
      if (!silent) {
        setLoadingConversations(false);
      }
    }
  };

  const loadMessages = async (conversationId, options = {}) => {
    const { silent = false } = options;
    const normalizedConversationId = toNumericId(conversationId);
    const requestSeq = messageRequestSeqRef.current + 1;
    messageRequestSeqRef.current = requestSeq;

    if (!normalizedConversationId) {
      setMessages([]);
      return;
    }

    try {
      if (!silent) {
        setLoadingMessages(true);
      }

      const response = await messagingApi.listMessages(normalizedConversationId);

      if (requestSeq !== messageRequestSeqRef.current) {
        return;
      }

      const messageItems = Array.isArray(response?.data?.data) ? response.data.data : [];
      const conversationPayload = response?.data?.conversation || null;

      setMessages((previous) => {
        if (previous.length !== messageItems.length) {
          return messageItems;
        }

        for (let index = 0; index < messageItems.length; index += 1) {
          const oldMessage = previous[index];
          const nextMessage = messageItems[index];

          if (
            oldMessage?.id !== nextMessage?.id
            || oldMessage?.status !== nextMessage?.status
            || oldMessage?.content !== nextMessage?.content
            || oldMessage?.read_at !== nextMessage?.read_at
            || oldMessage?.delivered_at !== nextMessage?.delivered_at
          ) {
            return messageItems;
          }
        }

        return previous;
      });

      if (conversationPayload?.id) {
        const payloadConversationId = toNumericId(conversationPayload.id);
        setConversations((previous) => previous.map((item) => (toNumericId(item?.id) === payloadConversationId ? { ...item, ...conversationPayload } : item)));
      }
    } catch (requestError) {
      if (requestSeq !== messageRequestSeqRef.current) {
        return;
      }

      if (!silent) {
        setError(requestError?.response?.data?.message || 'Impossible de charger les messages.');
        setMessages([]);
      }
    } finally {
      if (!silent) {
        setLoadingMessages(false);
      }
    }
  };

  const loadContextSources = async () => {
    if (senderRole === 'pharmacien') {
      try {
        const response = await ordonnanceApi.list({ per_page: 100, status: 'pending' });
        setOrdonnanceOptions(getListPayload(response));
      } catch {
        setOrdonnanceOptions([]);
      }
    }

    if (senderRole === 'receptionniste') {
      try {
        const response = await receptionistApi.listAppointments({ per_page: 100, scope: 'all' });
        setAppointmentOptions(getListPayload(response));
      } catch {
        setAppointmentOptions([]);
      }
    }
  };

  useDataSync(() => loadConversations({ silent: true }), {
    deps: [user?.id, selectedConversationId],
    intervalMs: 7000,
    enabled: Boolean(user?.id),
    runImmediately: false,
  });

  useDataSync(() => loadMessages(selectedConversationId, { silent: true }), {
    deps: [selectedConversationId],
    intervalMs: 5000,
    enabled: Boolean(selectedConversationId),
    runImmediately: false,
  });

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    loadConversations();
  }, [user?.id]);

  useEffect(() => {
    if (!selectedConversationId) {
      return;
    }

    loadMessages(selectedConversationId);
  }, [selectedConversationId]);

  useEffect(() => {
    loadContextSources();
  }, [senderRole]);

  useEffect(() => {
    if (contextType && !senderContextTypes.includes(contextType)) {
      setContextType('');
    }
  }, [contextType, senderContextTypes]);

  useEffect(() => {
    if (!messages.length) {
      lastMessageIdRef.current = null;
      lastConversationRef.current = toNumericId(selectedConversationId);
      return;
    }

    const latestMessage = messages[messages.length - 1];
    const latestMessageId = latestMessage?.id ?? null;
    const normalizedSelectedConversationId = toNumericId(selectedConversationId);
    const conversationChanged = lastConversationRef.current !== normalizedSelectedConversationId;
    const hasNewMessage = latestMessageId !== lastMessageIdRef.current;

    const container = messagesContainerRef.current;
    const nearBottom = !container
      || (container.scrollHeight - container.scrollTop - container.clientHeight) < 120;

    if (conversationChanged || (hasNewMessage && nearBottom)) {
      endRef.current?.scrollIntoView({ behavior: conversationChanged ? 'auto' : 'smooth' });
    }

    lastConversationRef.current = normalizedSelectedConversationId;
    lastMessageIdRef.current = latestMessageId;
  }, [messages, selectedConversationId]);

  const selectContact = (contact) => {
    const contactId = toNumericId(contact?.id);

    if (!contactId) {
      return;
    }

    const existingConversation = conversations.find((item) => toNumericId(item?.other_user?.id) === contactId);

    if (existingConversation) {
      setDraftContact(null);
      setSelectedConversationId(toNumericId(existingConversation?.id));
      return;
    }

    setSelectedConversationId(null);
    setMessages([]);
    setDraftContact(contact);
  };

  const clearContextInputs = () => {
    setContextType('');
    setOrdonnanceId('');
    setAppointmentId('');
    setCareNote('');
  };

  const sendMessage = async () => {
    const content = messageContent.trim();

    if (!content) {
      return;
    }

    if (!selectedConversationId && !draftContact?.id) {
      setError('Selectionnez une conversation ou un destinataire.');
      return;
    }

    const payload = {
      content,
    };

    if (selectedConversationId) {
      payload.conversation_id = selectedConversationId;
    } else {
      payload.receiver_id = toNumericId(draftContact?.id);
    }

    if (contextType) {
      payload.context_type = contextType;

      if (contextType === 'ordonnance') {
        if (!ordonnanceId) {
          setError('Selectionnez une ordonnance avant envoi.');
          return;
        }

        payload.context_payload = {
          ordonnance_id: Number(ordonnanceId),
        };
      }

      if (contextType === 'appointment_details') {
        if (!appointmentId) {
          setError('Selectionnez un rendez-vous avant envoi.');
          return;
        }

        payload.context_payload = {
          appointment_id: Number(appointmentId),
        };
      }

      if (contextType === 'care_note') {
        if (!careNote.trim()) {
          setError('Ajoutez une note de soin avant envoi.');
          return;
        }

        payload.context_payload = {
          note: careNote.trim(),
        };
      }
    }

    try {
      setSending(true);
      setError('');
      const response = await messagingApi.sendMessage(payload);
      const createdMessage = response?.data?.data || null;
      const targetConversationId = toNumericId(createdMessage?.conversation_id || selectedConversationId);

      setMessageContent('');
      clearContextInputs();

      if (targetConversationId) {
        setSelectedConversationId(targetConversationId);
        setDraftContact(null);
      }

      if (createdMessage && targetConversationId && toNumericId(selectedConversationId) === targetConversationId) {
        setMessages((previous) => {
          const messageId = toNumericId(createdMessage?.id);
          if (messageId && previous.some((item) => toNumericId(item?.id) === messageId)) {
            return previous;
          }

          return [...previous, createdMessage];
        });
      }

      const refreshTasks = [loadConversations({ silent: true })];
      if (targetConversationId) {
        refreshTasks.push(loadMessages(targetConversationId, { silent: true }));
      }

      Promise.allSettled(refreshTasks);

      setToast('Message envoye avec succes.');
      window.setTimeout(() => setToast(''), 1200);
    } catch (requestError) {
      const backendMessage = requestError?.response?.data?.message;
      const backendErrors = requestError?.response?.data?.errors;

      if (backendMessage) {
        setError(backendMessage);
      } else if (backendErrors && typeof backendErrors === 'object') {
        const firstError = Object.values(backendErrors).flat().find(Boolean);
        setError(firstError || 'Envoi du message impossible.');
      } else {
        setError('Envoi du message impossible.');
      }
    } finally {
      setSending(false);
    }
  };

  const renderAttachmentCard = (message) => {
    if (!message?.context_type) {
      return null;
    }

    if (message.context_type === 'ordonnance') {
      return (
        <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Ordonnance jointe: #{message?.context_payload?.ordonnance_id || '-'}
        </div>
      );
    }

    if (message.context_type === 'appointment_details') {
      return (
        <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
          Rendez-vous joint: #{message?.context_payload?.appointment_id || '-'}
        </div>
      );
    }

    if (message.context_type === 'care_note') {
      return (
        <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          Note de soin: {message?.context_payload?.note || '-'}
        </div>
      );
    }

    return null;
  };

  return (
    <RoleLayout
      role={layoutRole}
      title="Messagerie medicale"
      subtitle="Canal interne securise entre patient, reception, infirmier(e) et pharmacie."
      rightContent={(
        <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800">
          Non lus: {unreadTotal}
        </span>
      )}
    >
      {toast ? <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{toast}</p> : null}
      {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      <section className="grid gap-3 lg:grid-cols-[290px,1fr]">
        <aside className="app-panel-strong p-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Conversations</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
              {unreadTotal} non lu(s)
            </span>
          </div>

          <div className="mt-3 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Nouveau message</p>
            <div className="max-h-36 space-y-1.5 overflow-auto pr-1">
              {contacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => selectContact(contact)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left transition hover:border-slate-300"
                >
                  <p className="font-semibold text-slate-900">{contact.name}</p>
                  <p className="text-xs text-slate-500">{roleLabel[contact.role] || contact.role}</p>
                </button>
              ))}
              {contacts.length === 0 ? <p className="text-xs text-slate-500">Aucun contact disponible.</p> : null}
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            {loadingConversations ? <p className="text-sm text-slate-500">Chargement des conversations...</p> : null}

            <div className="max-h-[320px] space-y-1.5 overflow-auto pr-1">
              {conversations.map((conversation) => {
                const isActive = toNumericId(selectedConversationId) === toNumericId(conversation?.id);
                const last = conversation.last_message;
                const role = conversation?.other_user?.role;

                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => {
                      setDraftContact(null);
                      setSelectedConversationId(toNumericId(conversation?.id));
                    }}
                    className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                      isActive ? 'border-cyan-300 bg-cyan-50' : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{conversation?.other_user?.name || 'Conversation'}</p>
                      {conversation.unread_count > 0 ? (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                          {conversation.unread_count}
                        </span>
                      ) : null}
                    </div>
                    <p className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${roleBadgeClass[role] || 'bg-slate-100 text-slate-700'}`}>
                      {roleLabel[role] || role || 'Interlocuteur'}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs text-slate-600">{last?.content || 'Aucun message pour le moment.'}</p>
                  </button>
                );
              })}

              {!loadingConversations && conversations.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                  Aucune conversation existante.
                </p>
              ) : null}
            </div>
          </div>
        </aside>

        <article className="app-panel-strong flex min-h-[520px] max-h-[72vh] flex-col p-3.5 lg:min-h-[560px]">
          {activeContact ? (
            <>
              <header className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{activeContact.name}</p>
                    <p className="text-sm text-slate-500">{roleLabel[activeContact.role] || activeContact.role}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${roleBadgeClass[activeContact.role] || 'bg-slate-100 text-slate-700'}`}>
                    Conversation privee
                  </span>
                </div>
              </header>

              <div ref={messagesContainerRef} className="mt-2.5 min-h-[220px] max-h-[42vh] flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-white px-2.5 py-2.5">
                {loadingMessages && selectedConversationId ? <p className="text-sm text-slate-500">Chargement des messages...</p> : null}

                <div className="space-y-2.5">
                  {messages.map((message) => {
                    const isMine = Number(message.sender_id) === Number(user?.id);

                    return (
                      <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-2xl border px-2.5 py-1.5 ${isMine ? 'border-cyan-200 bg-cyan-50 text-cyan-900' : 'border-slate-200 bg-slate-50 text-slate-800'}`}>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          {renderAttachmentCard(message)}
                          <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-slate-500">
                            <span>{new Date(message.created_at).toLocaleString()}</span>
                            {isMine ? <span className="font-semibold">{message.status}</span> : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {messages.length === 0 && !loadingMessages ? (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                      Aucun message pour le moment. Ecrivez le premier message.
                    </p>
                  ) : null}
                  <div ref={endRef} />
                </div>
              </div>

              <div className="mt-2.5 rounded-xl border border-slate-200 bg-white p-2.5">
                {senderContextTypes.length > 0 ? (
                  <div className="mb-2.5 grid gap-2 md:grid-cols-[170px,1fr] md:items-start">
                    <select
                      className="app-select py-2.5"
                      value={contextType}
                      onChange={(event) => setContextType(event.target.value)}
                    >
                      <option value="">Sans piece jointe</option>
                      {senderContextTypes.map((type) => (
                        <option key={type} value={type}>{contextTypeLabels[type]}</option>
                      ))}
                    </select>

                    <div>
                      {contextType === 'ordonnance' ? (
                        <select
                          className="app-select py-2.5"
                          value={ordonnanceId}
                          onChange={(event) => setOrdonnanceId(event.target.value)}
                        >
                          <option value="">Selectionner ordonnance</option>
                          {ordonnanceOptions.map((item) => (
                            <option key={item.id} value={item.id}>
                              #{item.id} - {item?.patient?.name || 'Patient'} - {item.date || ''}
                            </option>
                          ))}
                        </select>
                      ) : null}

                      {contextType === 'appointment_details' ? (
                        <select
                          className="app-select py-2.5"
                          value={appointmentId}
                          onChange={(event) => setAppointmentId(event.target.value)}
                        >
                          <option value="">Selectionner rendez-vous</option>
                          {appointmentOptions.map((item) => (
                            <option key={item.id} value={item.id}>
                              #{item.id} - {item.patient_name || item?.patient?.name || 'Patient'} - {item.appointment_at || ''}
                            </option>
                          ))}
                        </select>
                      ) : null}

                      {contextType === 'care_note' ? (
                        <textarea
                          className="app-textarea !min-h-[4.5rem] py-2.5"
                          rows={2}
                          value={careNote}
                          onChange={(event) => setCareNote(event.target.value)}
                          placeholder="Ajouter une note de soin structuree..."
                        />
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="grid gap-2 sm:grid-cols-[1fr,auto]">
                  <textarea
                    rows={2}
                    className="app-textarea !min-h-[3.6rem] py-2.5"
                    value={messageContent}
                    onChange={(event) => setMessageContent(event.target.value)}
                    placeholder="Saisissez votre message..."
                  />
                  <button
                    type="button"
                    className="app-button-primary h-fit min-h-[2.4rem] px-4"
                    onClick={sendMessage}
                    disabled={sending}
                  >
                    {sending ? 'Envoi...' : 'Envoyer'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center text-slate-600">
              Selectionnez une conversation ou un contact pour demarrer la messagerie securisee.
            </div>
          )}
        </article>
      </section>
    </RoleLayout>
  );
};

export default SecureMessagingPage;
