import { AteStateCalculator } from "../../models/ate-editor-state.model";
import { AteImageSetSelection } from "../ate-image-multi-select.extension";

export const AteImageCalculator: AteStateCalculator = editor => {
  return {
    nodes: {
      isImage:
        editor.isActive("image") ||
        editor.isActive("resizableImage") ||
        editor.state.selection instanceof AteImageSetSelection,
    },
  };
};
