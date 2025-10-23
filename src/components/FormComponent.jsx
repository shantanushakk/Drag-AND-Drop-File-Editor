import React from 'react';
import { useDrag } from 'react-dnd';

function FormComponent({ component }) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: "formComponent",
    item: { id: component.id },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const dragStyle = {
    padding: '10px',
    border: '1px solid black',
    backgroundColor: isDragging ? 'lightgreen' : 'white',
    opacity: isDragging ? 0.5 : 1,
    cursor: 'move',
  };

  return (
    <div ref={drag} style={dragStyle}>
      {component.label}
    </div>
  );
}

export default FormComponent;