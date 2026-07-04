type ContactHoneypotFieldProps = {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

/**
 * Off-screen bot trap. Real users never see it (off-screen, aria-hidden) or tab to it
 * (tabIndex -1); automated spammers that fill every field trip it, and the server
 * silently drops any submission with a non-empty value. Not display:none — some bots skip
 * hidden fields, so it stays in the layout but off-screen.
 */
export const ContactHoneypotField = ({ value, onChange }: ContactHoneypotFieldProps) => {
  return (
    <div aria-hidden style={{ height: 1, left: -9999, overflow: "hidden", position: "absolute", width: 1 }}>
      <label>
        Company
        <input autoComplete="off" name="company" onChange={onChange} tabIndex={-1} value={value} />
      </label>
    </div>
  );
};
