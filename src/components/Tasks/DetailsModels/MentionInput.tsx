import { useTranslation } from "react-i18next";
import i18n from "i18next";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

// ======================================
// HELPERS
// ======================================

const toMentionHandle = (fullName = "") => {
  return fullName.replace(/\s+/g, "");
};

const normalizeUser = (user) => {
  if (!user) return null;
  if (typeof user === "string") return { _id: user, fullName: i18n.t("taskForms.user") };
  return user;
};

// ======================================
// MENTION INPUT
// ======================================

const MentionInput = ({
  value,
  onChange,
  onSend,
  assignedTo = [],
  isMobile = false,
  placeholder = undefined,
  disabled = false,
}) => {
  const { t } = useTranslation();

  const textareaRef = useRef(null);
  const dropdownRef = useRef(null);

  const [showDropdown, setShowDropdown] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mentions, setMentions] = useState([]);

  const users = useMemo(() => {
    const result = (assignedTo || [])
      .map(normalizeUser)
      .filter((u) => u && u._id && u.fullName);


    return result;
  }, [assignedTo]);

  const filteredUsers = useMemo(() => {
    if (!searchText) return users;
    const lower = searchText.toLowerCase();
    const result = users.filter((u) => {
      const name = (u.fullName || "").toLowerCase();
      return name.includes(lower);
    });


    return result;
  }, [users, searchText]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchText, showDropdown]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        textareaRef.current &&
        !textareaRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleChange = useCallback(
    (e) => {
      const newValue = e.target.value;


      onChange(newValue);

      const cursor = e.target.selectionStart ?? newValue.length;

      const textBeforeCursor = newValue.slice(0, cursor);
      const lastAtIndex = textBeforeCursor.lastIndexOf("@");


      if (lastAtIndex === -1) {
        setShowDropdown(false);
        setSearchText("");
        setMentionStartIndex(-1);
        return;
      }

      const textAfterAt = textBeforeCursor.slice(lastAtIndex + 1);

      if (/\s/.test(textAfterAt)) {
        setShowDropdown(false);
        setSearchText("");
        setMentionStartIndex(-1);
        return;
      }

      const charBeforeAt =
        lastAtIndex > 0 ? textBeforeCursor[lastAtIndex - 1] : " ";

      if (charBeforeAt && !/\s/.test(charBeforeAt)) {
        setShowDropdown(false);
        return;
      }

      setMentionStartIndex(lastAtIndex);
      setSearchText(textAfterAt);
      setShowDropdown(true);
    },
    [onChange],
  );

  const selectUser = useCallback(
    (user) => {

      if (!user || mentionStartIndex === -1) return;

      const handle = toMentionHandle(user.fullName);
      const before = value.slice(0, mentionStartIndex);
      const after = value.slice(mentionStartIndex + searchText.length + 1);

      const newValue = `${before}@${handle} ${after}`;

      onChange(newValue);

      setMentions((prev) => {
        if (prev.includes(user._id)) return prev;
        return [...prev, user._id];
      });

      setShowDropdown(false);
      setSearchText("");
      setMentionStartIndex(-1);

      setTimeout(() => {
        textareaRef.current?.focus();
      }, 0);
    },
    [value, mentionStartIndex, searchText, onChange],
  );

  const handleSend = useCallback(() => {

    if (!value.trim() || disabled) return;
    onSend?.(value, mentions);
    setMentions([]);
    setShowDropdown(false);
    setSearchText("");
    setMentionStartIndex(-1);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [value, mentions, onSend, disabled]);

  const handleKeyDown = useCallback(
    (e) => {

      if (showDropdown && filteredUsers.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredUsers.length - 1 ? prev + 1 : 0,
          );
          return;
        }

        if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredUsers.length - 1,
          );
          return;
        }

        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          selectUser(filteredUsers[selectedIndex]);
          return;
        }

        if (e.key === "Escape") {
          e.preventDefault();
          setShowDropdown(false);
          return;
        }
      }

      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [showDropdown, filteredUsers, selectedIndex, selectUser, handleSend],
  );

  const handleInput = useCallback((e) => {
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  }, []);

  return (
    <div className="relative flex-1">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        placeholder={placeholder || t("taskForms.writeComment")}
        disabled={disabled}
        rows={1}
        className="w-full border border-slate-200/60 rounded-2xl px-4 py-2.5 text-sm outline-none bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-300 resize-none min-h-[44px] max-h-[120px] transition placeholder:text-slate-400 disabled:opacity-60"
        style={{ height: "auto" }}
      />

      {showDropdown && filteredUsers.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute left-0 right-0 z-50 bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden bottom-full mb-2"
        >
          <div className="max-h-[220px] overflow-y-auto">
            {filteredUsers.map((user, index) => {
              const isSelected = index === selectedIndex;

              return (
                <button
                  key={user._id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectUser(user);
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 transition text-left ${
                    isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {(user.fullName || "U").charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {user.fullName}
                    </p>
                    {user.email && (
                      <p className="text-caption text-slate-400 truncate">
                        {user.email}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(MentionInput);
