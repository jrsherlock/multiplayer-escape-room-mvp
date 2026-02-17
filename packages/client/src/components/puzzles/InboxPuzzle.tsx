import React, { useState, useEffect } from "react";
import { getStateCallbacks } from "colyseus.js";
import { useGame } from "../../contexts/GameContext";
import { MessageType, InboxView } from "@cybercade/shared";

interface Email {
  id: string;
  subject: string;
  senderName: string;
  senderEmail: string;
  preview: string;
  hasAttachment: boolean;
  actualUrl: string;
  attachmentAnalysis: string;
}

export function InboxPuzzle() {
  const { room } = useGame();
  const [emails, setEmails] = useState<Email[]>([]);
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [viewAssignment, setViewAssignment] = useState<string>("");
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!room) return;

    const $ = getStateCallbacks(room);

    // Load initial emails
    $(room.state.inboxPuzzle).emails.onAdd((email: any) => {
      setEmails(prev => [...prev, {
        id: email.id,
        subject: email.subject,
        senderName: email.senderName,
        senderEmail: email.senderEmail,
        preview: email.preview,
        hasAttachment: email.hasAttachment,
        actualUrl: email.actualUrl,
        attachmentAnalysis: email.attachmentAnalysis,
      }]);
    });

    // Listen for flag changes
    $(room.state.inboxPuzzle).flagged.onAdd((value: boolean, key: string) => {
      setFlagged(prev => ({ ...prev, [key]: value }));
    });
    $(room.state.inboxPuzzle).flagged.onChange((value: boolean, key: string) => {
      setFlagged(prev => ({ ...prev, [key]: value }));
    });

    // Get view assignment
    $(room.state.inboxPuzzle).viewAssignment.onAdd((value: string, key: string) => {
      if (key === room.sessionId) {
        setViewAssignment(value);
      }
    });

    $(room.state.inboxPuzzle).listen("submitted", (value: boolean) => {
      setSubmitted(value);
    });
  }, [room]);

  const toggleFlag = (emailId: string) => {
    if (submitted || !room) return;
    const newFlagged = !flagged[emailId];
    room.send(MessageType.FLAG_EMAIL, { emailId, flagged: newFlagged });
  };

  const handleSubmit = () => {
    if (!room) return;
    room.send(MessageType.SUBMIT_FLAGS, {});
  };

  const isScanner = viewAssignment === InboxView.SCANNER;
  const selected = emails.find(e => e.id === selectedEmail);
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>
          {isScanner ? "Email Security Scanner" : "Company Inbox"}
        </h2>
        <p style={styles.subtitle}>
          {isScanner
            ? "Analyze email metadata. Share findings with your teammate via chat."
            : "Review incoming emails. Flag any you suspect are phishing attempts."
          }
        </p>
        <div style={styles.viewBadge}>
          {isScanner ? "SCANNER VIEW" : "INBOX VIEW"}
        </div>
      </div>

      <div style={styles.content}>
        <div style={styles.emailList}>
          {emails.map(email => (
            <div
              key={email.id}
              style={{
                ...styles.emailRow,
                ...(selectedEmail === email.id ? styles.emailSelected : {}),
                ...(flagged[email.id] ? styles.emailFlagged : {}),
              }}
              onClick={() => setSelectedEmail(email.id)}
            >
              <div style={styles.emailTop}>
                <span style={styles.emailSender}>{email.senderName}</span>
                {email.hasAttachment && <span style={styles.attachIcon}>ATTACH</span>}
                <button
                  style={{
                    ...styles.flagBtn,
                    ...(flagged[email.id] ? styles.flagBtnActive : {}),
                  }}
                  onClick={(e) => { e.stopPropagation(); toggleFlag(email.id); }}
                  disabled={submitted}
                >
                  {flagged[email.id] ? "FLAGGED" : "FLAG"}
                </button>
              </div>
              <div style={styles.emailSubject}>{email.subject}</div>
              <div style={styles.emailPreview}>{email.preview}</div>
            </div>
          ))}
        </div>

        <div style={styles.detail}>
          {selected ? (
            <div style={styles.detailContent}>
              <h3 style={styles.detailSubject}>{selected.subject}</h3>
              <div style={styles.detailMeta}>
                <div style={styles.metaRow}>
                  <span style={styles.metaLabel}>From:</span>
                  <span>{selected.senderName} &lt;{selected.senderEmail}&gt;</span>
                </div>
                {selected.hasAttachment && (
                  <div style={styles.metaRow}>
                    <span style={styles.metaLabel}>Attachment:</span>
                    <span>1 file attached</span>
                  </div>
                )}
              </div>

              <div style={styles.detailBody}>
                <p>{selected.preview}</p>
              </div>

              {isScanner && (
                <div style={styles.scannerData}>
                  <h4 style={styles.scannerTitle}>Security Analysis</h4>
                  {selected.actualUrl && (
                    <div style={styles.scannerRow}>
                      <span style={styles.scannerLabel}>Actual URL destination:</span>
                      <code style={styles.scannerCode}>{selected.actualUrl}</code>
                    </div>
                  )}
                  {selected.attachmentAnalysis && (
                    <div style={styles.scannerRow}>
                      <span style={styles.scannerLabel}>Attachment analysis:</span>
                      <code style={styles.scannerCode}>{selected.attachmentAnalysis}</code>
                    </div>
                  )}
                  {!selected.actualUrl && !selected.attachmentAnalysis && (
                    <p style={styles.scannerClean}>No suspicious indicators detected.</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div style={styles.detailEmpty}>
              <p>Select an email to view details</p>
            </div>
          )}
        </div>
      </div>

      <div style={styles.footer}>
        <span style={styles.flagCount}>
          {flaggedCount} email{flaggedCount !== 1 ? "s" : ""} flagged
        </span>
        {submitted ? (
          <span style={styles.submittedLabel}>Flags submitted -- awaiting results</span>
        ) : (
          <button className="primary" onClick={handleSubmit} style={styles.submitBtn}>
            Submit Flags
          </button>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "hidden",
  },
  header: {
    padding: "16px 20px",
    borderBottom: "1px solid var(--border-color)",
    background: "var(--bg-secondary)",
    position: "relative",
  },
  title: {
    fontSize: "18px",
    color: "var(--accent-cyan)",
    marginBottom: "4px",
  },
  subtitle: {
    fontSize: "12px",
    color: "var(--text-muted)",
  },
  viewBadge: {
    position: "absolute",
    top: "16px",
    right: "20px",
    fontSize: "10px",
    padding: "4px 10px",
    borderRadius: "3px",
    background: "rgba(0, 255, 204, 0.1)",
    color: "var(--accent-cyan)",
    fontWeight: 600,
    letterSpacing: "1px",
  },
  content: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
  },
  emailList: {
    width: "380px",
    overflowY: "auto",
    borderRight: "1px solid var(--border-color)",
    flexShrink: 0,
  },
  emailRow: {
    padding: "12px 16px",
    borderBottom: "1px solid var(--border-color)",
    cursor: "pointer",
    transition: "background 0.15s ease",
  },
  emailSelected: {
    background: "var(--bg-surface)",
  },
  emailFlagged: {
    borderLeft: "3px solid var(--accent-red)",
  },
  emailTop: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "4px",
  },
  emailSender: {
    fontWeight: 600,
    fontSize: "13px",
    flex: 1,
  },
  attachIcon: {
    fontSize: "9px",
    padding: "2px 5px",
    borderRadius: "2px",
    background: "var(--bg-surface)",
    color: "var(--text-muted)",
    letterSpacing: "0.5px",
  },
  flagBtn: {
    fontSize: "10px",
    padding: "3px 8px",
    borderRadius: "3px",
    border: "1px solid var(--border-color)",
    background: "transparent",
    color: "var(--text-muted)",
    cursor: "pointer",
    letterSpacing: "0.5px",
    fontWeight: 600,
  },
  flagBtnActive: {
    background: "rgba(255, 51, 68, 0.15)",
    borderColor: "var(--accent-red)",
    color: "var(--accent-red)",
  },
  emailSubject: {
    fontSize: "13px",
    fontWeight: 500,
    marginBottom: "2px",
  },
  emailPreview: {
    fontSize: "12px",
    color: "var(--text-muted)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  detail: {
    flex: 1,
    overflowY: "auto",
  },
  detailContent: {
    padding: "20px",
  },
  detailSubject: {
    fontSize: "20px",
    marginBottom: "16px",
  },
  detailMeta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    padding: "12px",
    background: "var(--bg-surface)",
    borderRadius: "4px",
    marginBottom: "16px",
    fontSize: "13px",
  },
  metaRow: {
    display: "flex",
    gap: "8px",
  },
  metaLabel: {
    color: "var(--text-muted)",
    fontWeight: 600,
    minWidth: "80px",
  },
  detailBody: {
    fontSize: "14px",
    lineHeight: "1.6",
    color: "var(--text-secondary)",
    marginBottom: "20px",
  },
  scannerData: {
    background: "rgba(0, 255, 204, 0.05)",
    border: "1px solid rgba(0, 255, 204, 0.2)",
    borderRadius: "6px",
    padding: "16px",
  },
  scannerTitle: {
    fontSize: "13px",
    color: "var(--accent-cyan)",
    textTransform: "uppercase",
    letterSpacing: "1px",
    marginBottom: "12px",
  },
  scannerRow: {
    marginBottom: "10px",
  },
  scannerLabel: {
    fontSize: "11px",
    color: "var(--text-muted)",
    display: "block",
    marginBottom: "4px",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  scannerCode: {
    fontSize: "13px",
    color: "var(--accent-orange)",
    background: "var(--bg-primary)",
    padding: "6px 10px",
    borderRadius: "3px",
    display: "block",
    wordBreak: "break-all",
  },
  scannerClean: {
    color: "var(--accent-green)",
    fontSize: "13px",
  },
  detailEmpty: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    color: "var(--text-muted)",
    fontSize: "14px",
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 20px",
    borderTop: "1px solid var(--border-color)",
    background: "var(--bg-secondary)",
    flexShrink: 0,
  },
  flagCount: {
    fontSize: "13px",
    color: "var(--text-secondary)",
  },
  submittedLabel: {
    fontSize: "13px",
    color: "var(--accent-green)",
    fontStyle: "italic",
  },
  submitBtn: {
    padding: "10px 24px",
  },
};
