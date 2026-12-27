import { useFileInput } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function UploadButton({ field }: FieldProp) {
  const { elementProps, triggerProps, files, open, setFiles, clear } = useFileInput(field);
  return (
    <div
      className="ds-drop"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        setFiles(event.dataTransfer.files);
      }}
    >
      <input {...elementProps} />
      <button {...triggerProps} onClick={open}>
        Upload file
      </button>{" "}
      {files.map((file) => file.name).join(", ") || "or drop it here"}{" "}
      {files.length > 0 && (
        <button type="button" onClick={clear}>
          Remove file
        </button>
      )}
    </div>
  );
}
