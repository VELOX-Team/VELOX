import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import htm from 'htm';

export const html = htm.bind(React.createElement);
export { React, useState, useEffect, useMemo, useRef, useCallback };
