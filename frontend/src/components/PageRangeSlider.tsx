import React from 'react';
import {
  Box,
  Typography,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  useTheme,
} from '@mui/material';

interface PageRangeSliderProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  disabled?: boolean;
}

export const PageRangeSlider: React.FC<PageRangeSliderProps> = ({
  min,
  max,
  value,
  onChange,
  disabled = false,
}) => {
  const theme = useTheme();

  const handleSliderChange = (event: Event, newValue: number | number[]) => {
    if (Array.isArray(newValue) && newValue.length === 2) {
      onChange([newValue[0], newValue[1]]);
    }
  };

  const handlePresetChange = (event: SelectChangeEvent<string>) => {
    const preset = event.target.value;
    switch (preset) {
      case 'all':
        onChange([min, max]);
        break;
      case 'first-half':
        onChange([min, Math.floor((min + max) / 2)]);
        break;
      case 'second-half':
        onChange([Math.floor((min + max) / 2) + 1, max]);
        break;
      case 'first-quarter':
        onChange([min, Math.floor(min + (max - min) / 4)]);
        break;
      case 'last-quarter':
        onChange([Math.floor(max - (max - min) / 4), max]);
        break;
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
        Page Range: {value[0]} - {value[1]}
      </Typography>

      <Box sx={{ px: 1 }}>
        <Slider
          value={value}
          onChange={handleSliderChange}
          valueLabelDisplay="auto"
          min={min}
          max={max}
          disabled={disabled}
          sx={{
            color: theme.palette.primary.main,
            '& .MuiSlider-thumb': {
              '&:hover, &.Mui-focusVisible': {
                boxShadow: `0px 0px 0px 8px ${theme.palette.primary.main}30`,
              },
            },
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
        <Typography variant="caption" color="text.secondary">
          Quick select:
        </Typography>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <Select
            value=""
            onChange={handlePresetChange}
            displayEmpty
            disabled={disabled}
          >
            <MenuItem value="all">All pages</MenuItem>
            <MenuItem value="first-half">First half</MenuItem>
            <MenuItem value="second-half">Second half</MenuItem>
            <MenuItem value="first-quarter">First quarter</MenuItem>
            <MenuItem value="last-quarter">Last quarter</MenuItem>
          </Select>
        </FormControl>
      </Box>
    </Box>
  );
};
