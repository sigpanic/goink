import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import EditorContextMenu, { type EditorMenuItem } from "./EditorContextMenu";

function item(overrides: Partial<EditorMenuItem> = {}): EditorMenuItem {
  return {
    id: "copy",
    label: "复制",
    shortcut: "Ctrl+C",
    onSelect: vi.fn(),
    ...overrides,
  };
}

describe("EditorContextMenu", () => {
  it("renders labels and shortcuts", () => {
    render(
      <EditorContextMenu x={10} y={20} items={[item()]} onClose={vi.fn()} />,
    );
    expect(screen.getByRole("menuitem", { name: /复制/ })).toBeInTheDocument();
    expect(screen.getByText("Ctrl+C")).toBeInTheDocument();
  });

  it("runs the item and closes the menu", () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <EditorContextMenu
        x={10}
        y={20}
        items={[item({ onSelect })]}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole("menuitem"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not run disabled items", () => {
    const onSelect = vi.fn();
    render(
      <EditorContextMenu
        x={10}
        y={20}
        items={[item({ onSelect, disabled: true })]}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("menuitem"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    render(
      <EditorContextMenu x={10} y={20} items={[item()]} onClose={onClose} />,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on outside pointer down only", () => {
    const onClose = vi.fn();
    render(
      <EditorContextMenu x={10} y={20} items={[item()]} onClose={onClose} />,
    );
    fireEvent.pointerDown(screen.getByRole("menu"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
